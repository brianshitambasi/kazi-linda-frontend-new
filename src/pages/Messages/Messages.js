import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Spinner, Modal } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { messageAPI } from '../../services/api';
import ClickableAvatar from '../../components/Common/ClickableAvatar';
import { FaSearch, FaPen, FaFacebookMessenger, FaImage, FaHeart, FaCheckCircle } from 'react-icons/fa';
import toast from 'react-hot-toast';
import moment from 'moment';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

// 🔥 FORCE SOCKET URL
const SOCKET_URL = 'https://kazi-linda.onrender.com';

const colors = {
  primary: '#0095f6',
  border: '#e0e0e0',
  textLight: '#65676b',
  bg: '#f0f2f5'
};

const Messages = () => {
  const { user, token } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  // 🔥 Use Refs to prevent stale state inside socket listeners
  const socketRef = useRef(null);
  const activeChatRef = useRef(activeChat);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // Fetch Conversations
  const fetchConversations = useCallback(async () => {
    try {
      const res = await messageAPI.getConversations();
      setConversations(res.data || []);
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoadingConvs(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // 🔥 SOCKET CONNECTION SETUP
  useEffect(() => {
    if (!user) return;

    // Force websocket to avoid Vercel/Render polling issues
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket'], 
      upgrade: false,
      reconnection: true,
      reconnectionAttempts: 10
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('✅ SOCKET CONNECTED:', socket.id);
      // Join the room AFTER connection is established
      socket.emit('join', user._id);
    });

    socket.on('connect_error', (err) => {
      console.error('❌ SOCKET CONNECTION ERROR:', err.message);
    });

    socket.on('new_message', (msg) => {
      console.log('📩 NEW MESSAGE FROM SOCKET:', msg);
      const currentChat = activeChatRef.current;
      const senderId = msg.senderId?._id || msg.senderId;
      
      // Append if it's for the current chat
      if (currentChat && senderId === currentChat.otherUser._id) {
        setMessages(prev => [...prev, msg]);
      }
      fetchConversations();
    });

    socket.on('user_typing', (senderId) => {
      const currentChat = activeChatRef.current;
      if (currentChat && currentChat.otherUser._id === senderId) {
        setIsTyping(true);
      }
    });

    socket.on('user_stop_typing', (senderId) => {
      const currentChat = activeChatRef.current;
      if (currentChat && currentChat.otherUser._id === senderId) {
        setIsTyping(false);
      }
    });

    return () => {
      socket.disconnect();
      console.log('Socket disconnected');
    };
  }, [user, fetchConversations]);

  // Handle URL Parameter for Direct Messaging
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const initialChatUserId = queryParams.get('user');
    
    if (initialChatUserId) {
      const existingConv = conversations.find(c => c.otherUser._id === initialChatUserId);
      if (existingConv) {
        setActiveChat(existingConv);
      } else {
        const fetchUserAndChat = async () => {
          try {
            const res = await fetch(`${SOCKET_URL}/api/profile/public/${initialChatUserId}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            const profileData = await res.json();
            setActiveChat({ otherUser: profileData });
          } catch (err) {
            setActiveChat({ otherUser: { _id: initialChatUserId, name: 'User', profilePicture: '' } });
          }
        };
        fetchUserAndChat();
      }
      navigate('/messages', { replace: true });
    }
  }, [location.search, conversations, token, navigate]);

  const fetchMessages = useCallback(async (userId) => {
    setLoadingMsgs(true);
    try {
      const res = await messageAPI.getMessages(userId);
      setMessages(res.data.messages || res.data || []);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      setLoadingMsgs(false);
    }
  }, []);

  useEffect(() => {
    if (activeChat) {
      fetchMessages(activeChat.otherUser._id);
    }
  }, [activeChat, fetchMessages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    const tempMsg = {
      _id: Date.now(),
      senderId: { _id: user._id, name: user.name, profilePicture: user.profilePicture },
      message: newMessage,
      createdAt: new Date().toISOString(),
      isTemp: true
    };
    
    setMessages(prev => [...prev, tempMsg]);
    const msgToSend = newMessage;
    setNewMessage('');
    
    if (socketRef.current) {
      socketRef.current.emit('stop_typing', { senderId: user._id, receiverId: activeChat.otherUser._id });
    }

    try {
      await messageAPI.sendMessage({
        receiverId: activeChat.otherUser._id,
        message: msgToSend
      });
      fetchMessages(activeChat.otherUser._id);
      fetchConversations(); 
    } catch (err) {
      toast.error('Failed to send message');
      setMessages(prev => prev.filter(m => m._id !== tempMsg._id));
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (!activeChat || !socketRef.current) return;

    socketRef.current.emit('typing', { senderId: user._id, receiverId: activeChat.otherUser._id });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (socketRef.current) {
        socketRef.current.emit('stop_typing', { senderId: user._id, receiverId: activeChat.otherUser._id });
      }
    }, 2000);
  };

  const filteredConversations = conversations.filter(conv => 
    conv.otherUser?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={styles.pageWrapper}>
      <div style={styles.container}>
        <div style={styles.sidebar}>
          <div style={styles.sidebarHeader}>
            <span style={{ fontWeight: 700, fontSize: 20 }}>{user?.name?.split(' ')[0]}</span>
          </div>

          <div style={styles.searchBox}>
            <FaSearch style={{ color: colors.textLight }} />
            <input type="text" placeholder="Search" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={styles.searchInput} />
          </div>

          <div style={styles.chatList}>
            {loadingConvs ? (
              <div style={{ textAlign: 'center', padding: 20 }}><Spinner animation="border" size="sm" /></div>
            ) : filteredConversations.length === 0 ? (
              <div style={{ padding: 20, color: colors.textLight, fontSize: 14, textAlign: 'center' }}>No messages yet.</div>
            ) : (
              filteredConversations.map((conv) => (
                <div 
                  key={conv._id} 
                  onClick={() => setActiveChat(conv)}
                  style={{ ...styles.chatItem, background: activeChat?._id === conv._id ? colors.bg : 'transparent' }}
                >
                  <ClickableAvatar userId={conv.otherUser._id} src={conv.otherUser.profilePicture} name={conv.otherUser.name} size={48} asLink={false} />
                  <div style={styles.chatInfo}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{conv.otherUser.name}</div>
                    <div style={{ color: colors.textLight, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>
                      {conv.lastMessage || 'Started a chat'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={styles.mainArea}>
          {!activeChat ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIconWrap}><FaFacebookMessenger size={48} color="#000" /></div>
              <h3 style={{ fontWeight: 400, marginTop: 20 }}>Your messages</h3>
              <p style={{ color: colors.textLight, fontSize: 14 }}>Select a conversation to start chatting.</p>
            </div>
          ) : (
            <div style={styles.chatWindow}>
              <div style={styles.chatHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <ClickableAvatar userId={activeChat.otherUser._id} src={activeChat.otherUser.profilePicture} name={activeChat.otherUser.name} size={36} asLink={false} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{activeChat.otherUser.name}</div>
                    <div style={{ fontSize: 12, color: colors.textLight }}>{activeChat.otherUser.role || 'Member'}</div>
                  </div>
                </div>
              </div>

              <div style={styles.messagesArea}>
                {loadingMsgs ? (
                  <div style={{ textAlign: 'center', padding: 20 }}><Spinner animation="border" size="sm" color={colors.primary} /></div>
                ) : messages.length === 0 ? (
                  <div style={{ textAlign: 'center', marginTop: 40, color: colors.textLight }}>
                    <ClickableAvatar userId={activeChat.otherUser._id} src={activeChat.otherUser.profilePicture} name={activeChat.otherUser.name} size={80} asLink={false} />
                    <h5 style={{ marginTop: 10 }}>{activeChat.otherUser.name}</h5>
                    <p style={{ fontSize: 13 }}>You're connected. Say hi!</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMe = msg.senderId === user._id || msg.senderId?._id === user._id;
                    return (
                      <div key={msg._id || idx} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
                        {!isMe && (
                          <div style={{ marginRight: 8 }}>
                            <ClickableAvatar userId={activeChat.otherUser._id} src={activeChat.otherUser.profilePicture} name={activeChat.otherUser.name} size={28} asLink={false} />
                          </div>
                        )}
                        <div style={{ background: isMe ? colors.primary : colors.bg, color: isMe ? '#fff' : '#000', padding: '10px 14px', borderRadius: 20, borderBottomRightRadius: isMe ? 4 : 20, borderBottomLeftRadius: isMe ? 20 : 4, maxWidth: '70%', fontSize: 14, opacity: msg.isTemp ? 0.7 : 1 }}>
                          {msg.message}
                        </div>
                      </div>
                    );
                  })
                )}

                {isTyping && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <ClickableAvatar userId={activeChat.otherUser._id} src={activeChat.otherUser.profilePicture} name={activeChat.otherUser.name} size={28} asLink={false} />
                    <div style={{ background: colors.bg, padding: '10px 14px', borderRadius: 20, color: colors.textLight, fontSize: 14, fontStyle: 'italic' }}>
                      typing...
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSendMessage} style={styles.inputArea}>
                <div style={styles.inputWrapper}>
                  <button type="button" style={styles.attachBtn}><FaImage size={20} color={colors.textLight} /></button>
                  <input type="text" placeholder="Message..." value={newMessage} onChange={handleTyping} style={styles.textInput} />
                  {newMessage.trim() ? (
                    <button type="submit" style={styles.sendBtn}>Send</button>
                  ) : (
                    <button type="button" style={styles.attachBtn}><FaHeart size={20} color={colors.textLight} /></button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  pageWrapper: { background: '#fff', height: 'calc(100vh - 56px)', display: 'flex', justifyContent: 'center' },
  container: { display: 'flex', width: '100%', maxWidth: 1100, height: '100%', border: `1px solid ${colors.border}`, borderRadius: 8, margin: '20px auto', overflow: 'hidden' },
  sidebar: { width: 350, borderRight: `1px solid ${colors.border}`, display: 'flex', flexDirection: 'column' },
  sidebarHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: `1px solid ${colors.border}` },
  searchBox: { display: 'flex', alignItems: 'center', background: colors.bg, margin: '12px 16px', padding: '8px 12px', borderRadius: 8, gap: 10 },
  searchInput: { border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 14 },
  chatList: { flex: 1, overflowY: 'auto' },
  chatItem: { display: 'flex', alignItems: 'center', padding: '12px 16px', cursor: 'pointer', gap: 12, transition: 'background 0.2s' },
  chatInfo: { flex: 1, minWidth: 0 },
  mainArea: { flex: 1, display: 'flex', flexDirection: 'column', background: '#fff' },
  emptyState: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
  emptyIconWrap: { width: 96, height: 96, border: '2px solid #000', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  chatWindow: { flex: 1, display: 'flex', flexDirection: 'column', height: '100%' },
  chatHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: `1px solid ${colors.border}` },
  messagesArea: { flex: 1, padding: '20px', overflowY: 'auto', background: '#fff' },
  inputArea: { padding: '12px 20px', borderTop: `1px solid ${colors.border}` },
  inputWrapper: { display: 'flex', alignItems: 'center', border: `1px solid ${colors.border}`, borderRadius: 24, padding: '4px 8px 4px 16px' },
  attachBtn: { background: 'transparent', border: 'none', cursor: 'pointer', padding: 8 },
  textInput: { flex: 1, border: 'none', outline: 'none', padding: '8px 0', fontSize: 15 },
  sendBtn: { background: 'transparent', border: 'none', color: colors.primary, fontWeight: 600, fontSize: 14, cursor: 'pointer', padding: '8px 12px' }
};

export default Messages;
