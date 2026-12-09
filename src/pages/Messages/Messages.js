import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Spinner, Modal } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { messageAPI } from '../../services/api';
import ClickableAvatar from '../../components/Common/ClickableAvatar';
import { 
  FaSearch, FaPen, FaPaperPlane, FaEllipsisH, 
  FaFacebookMessenger, FaImage, FaHeart, FaCheckCircle 
} from 'react-icons/fa';
import toast from 'react-hot-toast';
import moment from 'moment';
import { useLocation, useNavigate } from 'react-router-dom'; // <-- IMPORTED

const colors = {
  primary: '#2E7D32',
  light: '#E8F5E9',
  border: '#e0e0e0',
  text: '#050505',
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
  const messagesEndRef = useRef(null);

  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [loadingContacts, setLoadingContacts] = useState(false);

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

  // 🔥 NEW: Handle URL Parameter for Direct Messaging
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const initialChatUserId = queryParams.get('user');
    
    if (initialChatUserId) {
      // Check if a conversation already exists with this user
      const existingConv = conversations.find(c => c.otherUser._id === initialChatUserId);
      
      if (existingConv) {
        setActiveChat(existingConv);
      } else {
        // If no existing conversation, we need to fetch the user's profile details
        // to display their name and avatar in the chat header.
        const fetchUserAndChat = async () => {
          try {
            const res = await fetch(`https://kazi-linda.onrender.com/api/profile/public/${initialChatUserId}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            const profileData = await res.json();
            setActiveChat({ otherUser: profileData });
          } catch (err) {
            console.error('Failed to fetch user profile for chat:', err);
            // Fallback: just set the ID so they can still message
            setActiveChat({ otherUser: { _id: initialChatUserId, name: 'User', profilePicture: '' } });
          }
        };
        fetchUserAndChat();
      }
      
      // Clear the URL parameter after opening the chat
      navigate('/messages', { replace: true });
    }
  }, [location.search, conversations, token, navigate]);


  // Fetch Contacts for Modal
  const fetchContacts = async () => {
    setLoadingContacts(true);
    try {
      const [followersRes, followingRes] = await Promise.all([
        fetch(`https://kazi-linda.onrender.com/api/social/followers/${user._id}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`https://kazi-linda.onrender.com/api/social/following/${user._id}`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      
      const followers = await followersRes.json();
      const following = await followingRes.json();
      
      const merged = [...(Array.isArray(followers) ? followers : []), ...(Array.isArray(following) ? following : [])];
      const uniqueContacts = Array.from(new Map(merged.map(item => [item._id, item])).values());
      
      setContacts(uniqueContacts);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load contacts');
    } finally {
      setLoadingContacts(false);
    }
  };

  const handleOpenNewChat = () => {
    setShowNewChatModal(true);
    setSelectedContact(null);
    setContactSearch('');
    if (contacts.length === 0) fetchContacts();
  };

  const handleStartChat = () => {
    if (!selectedContact) return;
    
    const existing = conversations.find(c => c.otherUser._id === selectedContact._id);
    if (existing) {
      setActiveChat(existing);
    } else {
      setActiveChat({ otherUser: selectedContact });
    }
    setShowNewChatModal(false);
  };

  // Fetch Messages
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

  // Send Message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    const tempMsg = {
      _id: Date.now(),
      senderId: user._id,
      message: newMessage,
      createdAt: new Date().toISOString(),
      isTemp: true
    };
    setMessages(prev => [...prev, tempMsg]);
    setNewMessage('');

    try {
      await messageAPI.sendMessage({
        receiverId: activeChat.otherUser._id,
        message: tempMsg.message
      });
      fetchMessages(activeChat.otherUser._id);
      fetchConversations();
    } catch (err) {
      toast.error('Failed to send message');
      setMessages(prev => prev.filter(m => m._id !== tempMsg._id));
    }
  };

  const filteredConversations = conversations.filter(conv => 
    conv.otherUser?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredContacts = contacts.filter(c => 
    c.name?.toLowerCase().includes(contactSearch.toLowerCase())
  );

  return (
    <div style={styles.pageWrapper}>
      <div style={styles.container}>
        
        {/* LEFT SIDEBAR (Chat List) */}
        <div style={styles.sidebar}>
          <div style={styles.sidebarHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontWeight: 700, fontSize: 20 }}>{user?.name?.split(' ')[0]}</span>
            </div>
            <FaPen size={20} style={{ cursor: 'pointer' }} onClick={handleOpenNewChat} />
          </div>

          <div style={styles.searchBox}>
            <FaSearch style={{ color: colors.textLight }} />
            <input 
              type="text" 
              placeholder="Search" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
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
                  style={{
                    ...styles.chatItem,
                    background: activeChat?._id === conv._id ? colors.bg : 'transparent'
                  }}
                >
                  <ClickableAvatar userId={conv.otherUser._id} src={conv.otherUser.profilePicture} name={conv.otherUser.name} size={48} asLink={false} />
                  <div style={styles.chatInfo}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{conv.otherUser.name}</div>
                    <div style={{ color: colors.textLight, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140 }}>
                      {conv.lastMessage || 'Started a chat'}
                    </div>
                  </div>
                  {conv.lastMessageAt && (
                    <div style={{ fontSize: 11, color: colors.textLight }}>
                      {moment(conv.lastMessageAt).format('MMM D')}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT MAIN AREA */}
        <div style={styles.mainArea}>
          {!activeChat ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIconWrap}>
                <FaFacebookMessenger size={48} color="#000" />
              </div>
              <h3 style={{ fontWeight: 400, marginTop: 20 }}>Your messages</h3>
              <p style={{ color: colors.textLight, fontSize: 14 }}>Send a message to start a chat.</p>
              <button style={styles.sendMsgBtn} onClick={handleOpenNewChat}>
                Send message
              </button>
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
                <FaEllipsisH style={{ cursor: 'pointer' }} />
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
                        <div style={{
                          background: isMe ? colors.primary : colors.bg,
                          color: isMe ? '#fff' : '#000',
                          padding: '10px 14px',
                          borderRadius: 20,
                          borderBottomRightRadius: isMe ? 4 : 20,
                          borderBottomLeftRadius: isMe ? 20 : 4,
                          maxWidth: '70%',
                          fontSize: 14,
                          opacity: msg.isTemp ? 0.7 : 1
                        }}>
                          {msg.message}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSendMessage} style={styles.inputArea}>
                <div style={styles.inputWrapper}>
                  <button type="button" style={styles.attachBtn}><FaImage size={20} color={colors.textLight} /></button>
                  <input 
                    type="text" 
                    placeholder="Message..." 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    style={styles.textInput}
                  />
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

      {/* NEW MESSAGE MODAL */}
      <Modal show={showNewChatModal} onHide={() => setShowNewChatModal(false)} centered>
        <Modal.Header closeButton style={{ borderBottom: 'none', paddingBottom: 0 }}>
          <Modal.Title style={{ width: '100%', textAlign: 'center', fontSize: 16, fontWeight: 600 }}>New message</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: '0 0 16px' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: `1px solid ${colors.border}` }}>
            <span style={{ fontWeight: 600, marginRight: 12 }}>To:</span>
            <input 
              type="text" 
              placeholder="Search..." 
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              style={{ border: 'none', outline: 'none', flex: 1, fontSize: 15 }}
            />
          </div>

          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {loadingContacts ? (
              <div style={{ textAlign: 'center', padding: 20 }}><Spinner animation="border" size="sm" /></div>
            ) : filteredContacts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: colors.textLight }}>No contacts found</div>
            ) : (
              filteredContacts.map(contact => (
                <div 
                  key={contact._id} 
                  onClick={() => setSelectedContact(contact)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <ClickableAvatar userId={contact._id} src={contact.profilePicture} name={contact.name} size={44} asLink={false} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{contact.name}</div>
                      <div style={{ color: colors.textLight, fontSize: 13 }}>{contact.role || 'Member'}</div>
                    </div>
                  </div>
                  
                  <div style={{ 
                    width: 24, height: 24, borderRadius: '50%', 
                    border: `2px solid ${selectedContact?._id === contact._id ? '#0095f6' : '#ccc'}`,
                    background: selectedContact?._id === contact._id ? '#0095f6' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    {selectedContact?._id === contact._id && <FaCheckCircle size={14} color="#fff" />}
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ padding: '16px' }}>
            <button 
              onClick={handleStartChat}
              disabled={!selectedContact}
              style={{ 
                width: '100%', padding: '12px', borderRadius: 8, border: 'none', 
                background: selectedContact ? '#0095f6' : '#b2dffc', 
                color: '#fff', fontWeight: 600, fontSize: 15, cursor: selectedContact ? 'pointer' : 'not-allowed' 
              }}
            >
              Chat
            </button>
          </div>

        </Modal.Body>
      </Modal>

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
  sendMsgBtn: { background: '#0095f6', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 8, fontWeight: 600, marginTop: 16, cursor: 'pointer' },
  chatWindow: { flex: 1, display: 'flex', flexDirection: 'column', height: '100%' },
  chatHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: `1px solid ${colors.border}` },
  messagesArea: { flex: 1, padding: '20px', overflowY: 'auto', background: '#fff' },
  inputArea: { padding: '12px 20px', borderTop: `1px solid ${colors.border}` },
  inputWrapper: { display: 'flex', alignItems: 'center', border: `1px solid ${colors.border}`, borderRadius: 24, padding: '4px 8px 4px 16px' },
  attachBtn: { background: 'transparent', border: 'none', cursor: 'pointer', padding: 8 },
  textInput: { flex: 1, border: 'none', outline: 'none', padding: '8px 0', fontSize: 15 },
  sendBtn: { background: 'transparent', border: 'none', color: '#0095f6', fontWeight: 600, fontSize: 14, cursor: 'pointer', padding: '8px 12px' }
};

export default Messages;
