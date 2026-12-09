import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Spinner, Modal, Form, InputGroup, Button, ProgressBar } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import ClickableAvatar from '../components/Common/ClickableAvatar';
import FollowButton from '../components/Common/FollowButton';
import StoriesRing from '../components/Stories/StoriesRing';
import PostMenu from '../components/Posts/PostMenu';
import ShareMenu from '../components/Posts/ShareMenu';
import {
  FaHeart, FaComment, FaShare, FaSmile, FaImage,
  FaEllipsisH, FaGlobe, FaPaperPlane, FaThumbsUp, FaLaughBeam,
  FaSadTear, FaAngry, FaRegSmile, FaVideo, FaHome,
  FaUsers, FaBell, FaFacebookMessenger, FaSearch,
  FaTimes, FaNewspaper, FaBriefcase, FaShieldAlt, FaEnvelope, FaLeaf,
  FaBookmark, FaRegBookmark
} from 'react-icons/fa';
import toast from 'react-hot-toast';
import moment from 'moment';

const colors = {
  primary: '#0095f6',
  secondary: '#4cb5f9',
  accent: '#81C784',
  warning: '#FFC107',
  danger: '#F44336',
  dark: '#00376b',
  light: '#e6f4fa',
  gradient: 'linear-gradient(135deg, #00376b 0%, #0095f6 50%, #4cb5f9 100%)',
  gradientLight: 'linear-gradient(135deg, #e6f4fa 0%, #C8E6C9 100%)',
  text: '#00376b',
  textLight: '#fff',
  border: '#dbdbdb'
};

const KL_BRAND = colors.primary;

// FIXED: Replaced the broken dots with actual emojis
const reactionsList = [
  { type: 'like',  icon: FaThumbsUp,  color: '#1877f2', label: 'Like',  emoji: '👍' },
  { type: 'love',  icon: FaHeart,     color: '#f33e58', label: 'Love',  emoji: '❤️' },
  { type: 'haha',  icon: FaLaughBeam, color: '#f7b928', label: 'Haha',  emoji: '😂' },
  { type: 'wow',   icon: FaRegSmile,  color: '#f7b928', label: 'Wow',   emoji: '😮' },
  { type: 'sad',   icon: FaSadTear,   color: '#1877f2', label: 'Sad',   emoji: '😢' },
  { type: 'angry', icon: FaAngry,     color: '#e41e3f', label: 'Angry', emoji: '😡' },
];

const NewsFeed = () => {
  const { user, token } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showReactionMenu, setShowReactionMenu] = useState(null);
  const [reactionHover, setReactionHover] = useState(null);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [onlineFriends, setOnlineFriends] = useState([]);
  const [followingStatus, setFollowingStatus] = useState({});
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [shareContent, setShareContent] = useState('');
  const [shareText, setShareText] = useState('');
  const [reactions, setReactions] = useState({});
  const [savedPosts, setSavedPosts] = useState([]); // NEW: For the Save button
  const [activeNav, setActiveNav] = useState('feed');
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const reactionTimers = React.useRef({});
  const fileInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const fetchFeed = useCallback(async () => {
    try {
      const res = await fetch('https://kazi-linda.onrender.com/api/social/feed', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching feed:', err);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const fetchSuggestions = useCallback(async () => {
    try {
      const res = await fetch('https://kazi-linda.onrender.com/api/social/suggestions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setSuggestedUsers(Array.isArray(data) ? data.slice(0, 6) : []);
      const statuses = {};
      for (const u of data) {
        try {
          const r = await fetch(`https://kazi-linda.onrender.com/api/social/following/check/${u._id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const d = await r.json();
          statuses[u._id] = d.following;
        } catch { statuses[u._id] = false; }
      }
      setFollowingStatus(statuses);
    } catch (err) {
      setSuggestedUsers([]);
    }
  }, [token]);

  const fetchOnlineFriends = useCallback(async () => {
    try {
      const res = await fetch('https://kazi-linda.onrender.com/api/social/online-friends', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOnlineFriends(Array.isArray(data) ? data : []);
      }
    } catch (err) { }
  }, [token]);

  useEffect(() => {
    fetchFeed();
    fetchSuggestions();
    fetchOnlineFriends();
    const interval = setInterval(fetchFeed, 30000);
    return () => clearInterval(interval);
  }, [fetchFeed, fetchSuggestions, fetchOnlineFriends]);

  const handleMediaSelect = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File size must be less than 50MB');
      return;
    }
    setSelectedMedia(file);
    setMediaType(type);
    setMediaPreview(URL.createObjectURL(file));
    setShowMediaModal(true);
  };

  const uploadMedia = async (file, type) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'kazi_linda_uploads');
    formData.append('resource_type', type === 'video' ? 'video' : 'image');
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `https://api.cloudinary.com/v1_1/denczbmin/${type === 'video' ? 'video' : 'image'}/upload`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status === 200) resolve(JSON.parse(xhr.responseText).secure_url);
        else reject(new Error('Upload failed'));
      };
      xhr.onerror = () => reject(new Error('Upload failed'));
      xhr.send(formData);
    });
  };

  const handleCreatePost = async () => {
    if (!newPost.trim() && !selectedMedia) {
      toast.error('Please write something or add media');
      return;
    }
    setPosting(true);
    setUploadProgress(0);
    try {
      let mediaUrl = null;
      let finalMediaType = null;
      if (selectedMedia) {
        mediaUrl = await uploadMedia(selectedMedia, mediaType);
        finalMediaType = mediaType;
      }
      const response = await fetch('https://kazi-linda.onrender.com/api/social/posts', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newPost,
          media: mediaUrl ? [mediaUrl] : [],
          mediaType: finalMediaType || 'text',
          privacy: 'public',
          postType: 'status'
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setPosts([data, ...posts]);
        setNewPost('');
        setSelectedMedia(null);
        setMediaPreview(null);
        setMediaType(null);
        setShowMediaModal(false);
        toast.success('Post shared!');
      } else {
        toast.error(data.message || 'Failed to post');
      }
    } catch (err) {
      toast.error('Failed to upload. Please try again.');
    } finally {
      setPosting(false);
      setUploadProgress(0);
    }
  };

  const handleReaction = async (postId, reactionType) => {
    try {
      const response = await fetch(`https://kazi-linda.onrender.com/api/social/posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      if (response.ok) {
        setReactions({ ...reactions, [postId]: reactionType });
        fetchFeed();
      }
      setShowReactionMenu(null);
    } catch (err) {
      toast.error('Failed to react');
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    try {
      const response = await fetch(`https://kazi-linda.onrender.com/api/social/posts/${selectedPost._id}/comment`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: commentText }),
      });
      if (response.ok) {
        setCommentText('');
        setShowCommentModal(false);
        fetchFeed();
        toast.success('Comment added!');
      }
    } catch {
      toast.error('Failed to add comment');
    }
  };

  const handleShare = async () => {
    try {
      const response = await fetch('https://kazi-linda.onrender.com/api/social/posts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: shareText || `Shared a post from ${selectedPost?.author?.name}`,
          originalPost: selectedPost?._id,
          postType: 'share'
        }),
      });
      if (response.ok) {
        setShowShareModal(false);
        setShareText('');
        fetchFeed();
        toast.success('Post shared!');
      }
    } catch {
      toast.error('Failed to share');
    }
  };

  // NEW: Toggle Save Bookmark
  const toggleSave = (postId) => {
    if (savedPosts.includes(postId)) {
      setSavedPosts(savedPosts.filter(id => id !== postId));
      toast.success('Removed from saved');
    } else {
      setSavedPosts([...savedPosts, postId]);
      toast.success('Saved to collection');
    }
  };

  const openReaction = (postId) => {
    clearTimeout(reactionTimers.current[postId]);
    setShowReactionMenu(postId);
  };
  const closeReaction = (postId) => {
    reactionTimers.current[postId] = setTimeout(() => setShowReactionMenu(null), 300);
  };

  const getReaction = (postId) => reactions[postId] || null;
  const activeReaction = (postId) => reactionsList.find(r => r.type === getReaction(postId));

  if (loading) {
    return (
      <div style={styles.loadingWrap}>
        <div style={styles.loadingLogo}><FaLeaf /></div>
        <Spinner animation="border" style={{ color: KL_BRAND, marginTop: 16 }} />
      </div>
    );
  }

  const navTabs = [
    { id: 'home', icon: FaHome, label: 'Home', link: '/' },
    { id: 'feed', icon: FaNewspaper, label: 'Feed', link: '/news' },
    { id: 'discover', icon: FaUsers, label: 'Discover', link: '/discover' },
    { id: 'jobs', icon: FaBriefcase, label: 'Jobs', link: '/jobs' },
    { id: 'verify', icon: FaShieldAlt, label: 'Verify', link: '/verify' },
  ];

  const leftLinks = [
    { icon: FaNewspaper, label: 'News Feed', color: '#0095f6', link: '/news' },
    { icon: FaUsers, label: 'Discover', color: '#0095f6', link: '/discover' },
    { icon: FaBriefcase, label: 'Jobs', color: '#0095f6', link: '/jobs' },
    { icon: FaEnvelope, label: 'Messages', color: '#0095f6', link: '/messages' },
    { icon: FaShieldAlt, label: 'Verify Employer', color: '#0095f6', link: '/verify' },
  ];
    { icon: FaHome, label: 'Home', color: colors.primary, link: '/' },
    { icon: FaNewspaper, label: 'News Feed', color: colors.warning, link: '/news' },
    { icon: FaUsers, label: 'Discover', color: colors.secondary, link: '/discover' },
    { icon: FaBriefcase, label: 'Jobs', color: colors.danger, link: '/jobs' },
    { icon: FaShieldAlt, label: 'Verify', color: colors.accent, link: '/verify' },
    { icon: FaEnvelope, label: 'Messages', color: colors.primary, link: '/messages' },
  ];

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <div style={styles.navLeft}>
          <Link to="/" style={styles.logoBox}>
            <FaLeaf size={20} color="#fff" />
          </Link>
          <div style={styles.searchBox}>
            <FaSearch style={styles.searchIcon} />
            <input style={styles.searchInput} placeholder="Search KaziLinda" />
          </div>
        </div>

        <div style={styles.navCenter}>
          {navTabs.map(tab => (
            <Link key={tab.id} to={tab.link} style={{ ...styles.navTab, ...(activeNav === tab.id ? styles.navTabActive : {}) }} onClick={() => setActiveNav(tab.id)} title={tab.label}>
              <tab.icon size={24} style={{ color: activeNav === tab.id ? KL_BRAND : '#65676b' }} />
              {activeNav === tab.id && <div style={styles.navTabLine} />}
            </Link>
          ))}
        </div>

        <div style={styles.navRight}>
          <button style={styles.navIconBtn} title="Menu"><div style={styles.navIconInner}><FaEllipsisH size={18} color="#050505" /></div></button>
          <button style={styles.navIconBtn} title="Messenger"><div style={styles.navIconInner}><FaFacebookMessenger size={18} color="#050505" /></div><span style={styles.badge}>3</span></button>
          <button style={styles.navIconBtn} title="Notifications"><div style={styles.navIconInner}><FaBell size={18} color="#050505" /></div><span style={styles.badge}>9</span></button>
          <ClickableAvatar userId={user?._id} src={user?.profilePicture} name={user?.name} size={40} />
        </div>
      </nav>

      <div style={styles.body}>
        <aside style={styles.leftSidebar}>
          <Link to={`/profile/${user?._id}`} style={styles.sidebarProfileLink}>
            <ClickableAvatar userId={user?._id} src={user?.profilePicture} name={user?.name} size={36} />
            <span style={styles.sidebarLinkText}>{user?.name}</span>
          </Link>

          {leftLinks.map(({ icon: Icon, label, color, link }) => (
            <Link key={label} to={link} style={styles.sidebarNavItem}>
              <span style={{ ...styles.sidebarIconWrap, background: color + '22' }}><Icon size={18} color={color} /></span>
              <span style={styles.sidebarLinkText}>{label}</span>
            </Link>
          ))}

          <div style={styles.sidebarDivider} />
          <div style={styles.sidebarSectionTitle}>Your shortcuts</div>

          {suggestedUsers.slice(0, 3).map(u => (
            <Link key={u._id} to={`/profile/${u._id}`} style={styles.sidebarProfileLink}>
              <ClickableAvatar userId={u._id} src={u.profilePicture} size={36} />
              <span style={styles.sidebarLinkText}>{u.name}</span>
            </Link>
          ))}

          <div style={styles.sidebarDivider} />
          <div style={styles.sidebarFooter}><FaLeaf /> Privacy · Terms · Advertising<br />© {new Date().getFullYear()} KaziLinda</div>
        </aside>

        <main style={styles.feedCol}>
          <StoriesRing />

          <div style={styles.card}>
            <div style={styles.createPostTop}>
              <ClickableAvatar userId={user?._id} src={user?.profilePicture} name={user?.name} size={40} />
              <div style={styles.createPostInput} onClick={() => document.getElementById('kl-post-textarea').focus()}>
                <textarea id="kl-post-textarea" rows={1} placeholder={`What's on your mind, ${user?.name?.split(' ')[0]}?`} value={newPost} onChange={e => setNewPost(e.target.value)} style={styles.createTextarea} />
              </div>
            </div>
            
            {mediaPreview && (
              <div style={styles.mediaPreviewContainer}>
                <div style={styles.mediaPreviewHeader}>
                  <span>Media preview</span>
                  <button onClick={() => { setMediaPreview(null); setSelectedMedia(null); }} style={styles.removeMediaBtn}><FaTimes /></button>
                </div>
                {mediaType === 'video' ? <video src={mediaPreview} controls style={styles.mediaPreview} /> : <img src={mediaPreview} alt="Preview" style={styles.mediaPreview} />}
              </div>
            )}
            
            <div style={styles.cardDivider} />
            <div style={styles.createPostActions}>
              <input type="file" ref={fileInputRef} accept="image/*" style={{ display: 'none' }} onChange={(e) => handleMediaSelect(e, 'photo')} />
              <input type="file" ref={videoInputRef} accept="video/*" style={{ display: 'none' }} onChange={(e) => handleMediaSelect(e, 'video')} />
              <button style={styles.cpActionBtn} onClick={() => videoInputRef.current?.click()}><FaVideo color="#45bd62" size={20} /><span style={{ color: '#45bd62', fontWeight: 600 }}>Live video</span></button>
              <button style={styles.cpActionBtn} onClick={() => fileInputRef.current?.click()}><FaImage color="#1877f2" size={20} /><span style={{ color: '#1877f2', fontWeight: 600 }}>Photo/Video</span></button>
              <button style={styles.cpActionBtn}><FaSmile color={KL_BRAND} size={20} /><span style={{ color: KL_BRAND, fontWeight: 600 }}>Feeling</span></button>
              <button style={styles.postBtn} onClick={handleCreatePost} disabled={posting}>{posting ? <Spinner animation="border" size="sm" /> : 'Post'}</button>
            </div>
            {posting && uploadProgress > 0 && <ProgressBar now={uploadProgress} label={`${uploadProgress}%`} style={styles.uploadProgress} />}
          </div>

          {posts.map(post => {
            const reaction = activeReaction(post._id);
            const isSaved = savedPosts.includes(post._id);
            
            return (
              <div key={post._id} style={styles.card}>
                <div style={styles.postHeader}>
                  <div style={styles.postAuthorRow}>
                    <ClickableAvatar userId={post.author?._id} src={post.author?.profilePicture} name={post.author?.name} size={40} />
                    <div style={{ marginLeft: 8 }}>
                      <div style={styles.postAuthorName}>{post.author?.name}</div>
                      <div style={styles.postMeta}>{moment(post.createdAt).fromNow()} · <FaGlobe size={10} color="#65676b" /></div>
                    </div>
                  </div>
                  {/* REPLACED WITH POST MENU COMPONENT */}
                  <PostMenu post={post} onDelete={(id) => setPosts(posts.filter(p => p._id !== id))} />
                </div>

                <div style={styles.postContent}>{post.content}</div>

                {post.media?.length > 0 && (
                  <div style={styles.postMedia}>
                    {post.mediaType === 'video' ? <video src={post.media[0]} controls style={styles.postMediaEl} /> : <img src={post.media[0]} alt="Post" style={styles.postMediaEl} />}
                  </div>
                )}

                <div style={styles.postStats}>
                  <div style={styles.statsLeft}>
                    {post.likes?.length > 0 && (
                      <><div style={styles.reactionCircle}>👍</div><span style={styles.statsCount}>{post.likes.length}</span></>
                    )}
                  </div>
                  <div style={styles.statsRight}>
                    <span style={styles.statsLink} onClick={() => { setSelectedPost(post); setShowCommentModal(true); }}>{post.comments?.length || 0} comments</span>
                    <span style={{ ...styles.statsLink, marginLeft: 12 }} onClick={() => { setSelectedPost(post); setShowShareModal(true); }}>{post.shares?.length || 0} shares</span>
                  </div>
                </div>

                {/* ========================================== */}
                {/* 🔥 THE INSTAGRAM STYLE ACTION BAR 🔥 */}
                {/* ========================================== */}
                <div style={styles.postActions}>
                  
                  {/* Left Side: Like, Comment, Share */}
                  <div style={styles.actionGroup}>
                    {/* Like Button with Hover Reactions */}
                    <div style={{ position: 'relative' }}>
                      <button
                        style={{ ...styles.iconBtn, color: reaction ? reaction.color : '#262626' }}
                        onMouseEnter={() => openReaction(post._id)}
                        onMouseLeave={() => closeReaction(post._id)}
                        onClick={() => handleReaction(post._id, 'like')}
                      >
                        {reaction ? <span style={{ fontSize: 22 }}>{reaction.emoji}</span> : <FaHeart size={24} />}
                      </button>

                      {showReactionMenu === post._id && (
                        <div style={styles.reactionPopup} onMouseEnter={() => openReaction(post._id)} onMouseLeave={() => closeReaction(post._id)}>
                          {reactionsList.map(r => (
                            <button
                              key={r.type}
                              style={{
                                ...styles.reactionOption,
                                transform: reactionHover === `${post._id}-${r.type}` ? 'scale(1.35) translateY(-6px)' : 'scale(1)',
                              }}
                              onMouseEnter={() => setReactionHover(`${post._id}-${r.type}`)}
                              onMouseLeave={() => setReactionHover(null)}
                              onClick={() => handleReaction(post._id, r.type)}
                              title={r.label}
                            >
                              <span style={{ fontSize: 28 }}>{r.emoji}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Comment Button */}
                    <button style={styles.iconBtn} onClick={() => { setSelectedPost(post); setShowCommentModal(true); }}>
                      <FaComment size={24} />
                    </button>

                    {/* Share Button */}
                    <button style={styles.iconBtn} onClick={() => { 
                      setShareUrl(`${window.location.origin}/post/${post._id}`); 
                      setShareContent(post.content);
                      setShowShareMenu(true); 
                    }}>
                      <FaPaperPlane size={24} style={{ transform: 'rotate(-15deg)' }} />
                    </button>
                  </div>

                  {/* Right Side: Save / Bookmark */}
                  <div style={styles.actionGroup}>
                    <button style={styles.iconBtn} onClick={() => toggleSave(post._id)}>
                      {isSaved ? <FaBookmark size={24} color="#262626" /> : <FaRegBookmark size={24} color="#262626" />}
                    </button>
                  </div>

                </div>

              </div>
            );
          })}

          {posts.length === 0 && (
            <div style={styles.emptyFeed}>
              <FaGlobe size={48} color={KL_BRAND} />
              <p style={{ marginTop: 12, color: '#65676b' }}>Your feed is empty. Follow people to see posts!</p>
            </div>
          )}
        </main>

        <aside style={styles.rightSidebar}>
          <div style={styles.rsSectionTitle}>People you may know</div>
          {suggestedUsers.map(suggestion => (
            <div key={suggestion._id} style={styles.rsUserRow}>
              <ClickableAvatar userId={suggestion._id} src={suggestion.profilePicture} name={suggestion.name} size={40} />
              <div style={styles.rsUserInfo}>
                <div style={styles.rsUserName}>{suggestion.name}</div>
                <div style={styles.rsUserMeta}>{suggestion.role || 'KaziLinda member'}</div>
              </div>
              <FollowButton
                userId={suggestion._id}
                isFollowingProp={followingStatus[suggestion._id] || false}
                onFollowChange={newStatus => {
                  setFollowingStatus({ ...followingStatus, [suggestion._id]: newStatus });
                  fetchSuggestions();
                }}
                token={token}
              />
            </div>
          ))}
          {suggestedUsers.length === 0 && <div style={styles.rsEmpty}>No suggestions right now</div>}

          <div style={styles.sidebarDivider} />

          <div style={styles.rsSectionTitle}>Online Friends</div>
          {onlineFriends.map(friend => (
            <div key={friend._id} style={styles.rsContactRow}>
              <div style={{ position: 'relative' }}>
                <ClickableAvatar userId={friend._id} src={friend.profilePicture} name={friend.name} size={36} showOnline isOnline={friend.isOnline} />
                {friend.isOnline && <span style={styles.onlineDot} />}
              </div>
              <div style={styles.rsContactName}>{friend.name}</div>
            </div>
          ))}
          {onlineFriends.length === 0 && <div style={styles.rsEmpty}>No friends online</div>}

          <div style={styles.sidebarDivider} />
          <div style={styles.rsFooter}>© {new Date().getFullYear()} KaziLinda</div>
        </aside>
      </div>

      {/* Modals remain the same */}
      <Modal show={showCommentModal} onHide={() => setShowCommentModal(false)} centered size="lg">
        <Modal.Header closeButton style={styles.modalHeader}>
          <Modal.Title style={{ fontSize: 20, fontWeight: 700 }}>{selectedPost?.author?.name}'s post</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: '0 0 16px' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #dddfe2' }}>
            <p style={{ margin: 0 }}>{selectedPost?.content}</p>
          </div>
          <div style={{ padding: '12px 16px', maxHeight: 320, overflowY: 'auto' }}>
            {selectedPost?.comments?.map(comment => (
              <div key={comment._id} style={styles.commentItem}>
                <ClickableAvatar userId={comment.user?._id} src={comment.user?.profilePicture} size={32} />
                <div style={styles.commentBubble}>
                  <strong style={{ fontSize: 13 }}>{comment.user?.name}</strong>
                  <p style={{ margin: 0, fontSize: 15 }}>{comment.text}</p>
                  <span style={styles.commentTime}>{moment(comment.createdAt).fromNow()}</span>
                </div>
              </div>
            ))}
            {!selectedPost?.comments?.length && <div style={{ textAlign: 'center', color: '#65676b', padding: 16 }}>No comments yet. Be the first!</div>}
          </div>
          <div style={{ padding: '0 16px' }}>
            <InputGroup>
              <ClickableAvatar userId={user?._id} src={user?.profilePicture} name={user?.name} size={32} />
              <Form.Control placeholder="Write a comment…" value={commentText} onChange={e => setCommentText(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddComment()} style={{ borderRadius: '20px', marginLeft: 8, background: '#f0f2f5', border: 'none' }} />
              <Button onClick={handleAddComment} style={{ background: KL_BRAND, border: 'none', borderRadius: '50%', width: 36, height: 36, padding: 0, marginLeft: 8 }}><FaPaperPlane size={14} /></Button>
            </InputGroup>
          </div>
        </Modal.Body>
      </Modal>

      <Modal show={showShareModal} onHide={() => setShowShareModal(false)} centered>
        <Modal.Header closeButton style={styles.modalHeader}>
          <Modal.Title style={{ fontSize: 16, fontWeight: 600, textAlign: 'center', width: '100%' }}>Share</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <ClickableAvatar userId={user?._id} src={user?.profilePicture} name={user?.name} size={40} />
            <div>
              <strong>{user?.name}</strong>
              <div style={{ fontSize: 13, color: '#65676b', display: 'flex', alignItems: 'center', gap: 4 }}><FaGlobe size={11} /> Public</div>
            </div>
          </div>
          <Form.Control as="textarea" rows={3} placeholder="Say something about this…" value={shareText} onChange={e => setShareText(e.target.value)} style={{ border: 'none', outline: 'none', resize: 'none', fontSize: 20, padding: 0 }} />
          {selectedPost && (
            <div style={styles.sharePreview}>
              <strong style={{ fontSize: 13 }}>{selectedPost.author?.name}</strong>
              <p style={{ margin: 0, fontSize: 14, color: '#65676b' }}>{selectedPost.content?.slice(0, 120)}…</p>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer style={{ border: 'none' }}>
          <Button onClick={handleShare} style={{ background: '#0095f6', border: 'none', borderRadius: 8, fontWeight: 700, width: '100%', padding: '10px' }}>Share</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showMediaModal} onHide={() => setShowMediaModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Add Media</Modal.Title></Modal.Header>
        <Modal.Body style={{ textAlign: 'center' }}>
          {mediaPreview && (mediaType === 'video' ? <video src={mediaPreview} controls style={{ maxWidth: '100%', maxHeight: '400px' }} /> : <img src={mediaPreview} alt="Preview" style={{ maxWidth: '100%', maxHeight: '400px' }} />)}
          <Form.Group className="mt-3">
            <Form.Label>Add caption (optional)</Form.Label>
            <Form.Control as="textarea" rows={2} placeholder="Write something about your photo/video..." value={newPost} onChange={(e) => setNewPost(e.target.value)} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowMediaModal(false)}>Cancel</Button>
          <Button variant="warning" onClick={handleCreatePost} disabled={posting}>{posting ? <Spinner animation="border" size="sm" /> : 'Post'}</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showShareMenu} onHide={() => setShowShareMenu(false)} centered>
        <Modal.Header closeButton style={{ borderBottom: 'none' }}>
          <Modal.Title style={{ fontSize: 16, fontWeight: 600, width: '100%', textAlign: 'center' }}>Share Post</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: 0 }}>
          <ShareMenu 
            postUrl={shareUrl} 
            postContent={shareContent} 
            onClose={() => setShowShareMenu(false)} 
          />
        </Modal.Body>
      </Modal>
    </div>
  );
};

const styles = {
  page: { background: colors.gradientLight, minHeight: '100vh', fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" },
  loadingWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: colors.gradientLight },
  loadingLogo: { width: 60, height: 60, borderRadius: '50%', background: colors.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900, fontSize: 24, fontStyle: 'italic' },
  nav: { position: 'fixed', top: 0, left: 0, right: 0, height: 56, background: '#fff', borderBottom: `1px solid ${colors.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 200, boxShadow: '0 2px 4px rgba(0,0,0,.08)' },
  navLeft: { display: 'flex', alignItems: 'center', gap: 8 }, navCenter: { display: 'flex', gap: 4 }, navRight: { display: 'flex', alignItems: 'center', gap: 8 },
  logoBox: { width: 40, height: 40, borderRadius: '50%', background: colors.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' },
  searchBox: { position: 'relative', display: 'flex', alignItems: 'center' },
  searchIcon: { position: 'absolute', left: 12, color: '#65676b', fontSize: 14 }, searchInput: { background: colors.light, border: 'none', borderRadius: 20, padding: '8px 16px 8px 36px', fontSize: 15, outline: 'none', width: 240, color: '#050505' },
  navTab: { width: 100, height: 48, border: 'none', background: 'transparent', borderRadius: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', textDecoration: 'none' },
  navTabActive: { background: colors.light }, navTabLine: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: colors.primary, borderRadius: '2px 2px 0 0' },
  navIconBtn: { position: 'relative', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }, navIconInner: { width: 40, height: 40, borderRadius: '50%', background: colors.light, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 0, right: 0, background: colors.danger, color: '#fff', borderRadius: 10, fontSize: 11, fontWeight: 700, padding: '1px 5px', minWidth: 18, textAlign: 'center' },
  body: { display: 'flex', paddingTop: 56, maxWidth: 1440, margin: '0 auto' }, leftSidebar: { width: 280, flexShrink: 0, padding: '12px 8px', position: 'sticky', top: 56, height: 'calc(100vh - 56px)', overflowY: 'auto' },
  sidebarProfileLink: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 8px', borderRadius: 8, textDecoration: 'none', color: colors.text, fontWeight: 500, fontSize: 15 },
  sidebarNavItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 8px', borderRadius: 8, textDecoration: 'none', width: '100%', fontWeight: 500, fontSize: 15, color: colors.text, textAlign: 'left' },
  sidebarIconWrap: { width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, sidebarLinkText: { fontSize: 15, fontWeight: 500, color: colors.text },
  sidebarDivider: { borderTop: `1px solid ${colors.border}`, margin: '8px 0' }, sidebarSectionTitle: { fontSize: 17, fontWeight: 700, color: '#65676b', padding: '8px 8px', marginBottom: 4 },
  sidebarFooter: { fontSize: 12, color: '#65676b', padding: 8, lineHeight: 1.8 }, feedCol: { flex: 1, maxWidth: 590, margin: '0 auto', padding: '16px 8px', minWidth: 0 },
  card: { background: '#fff', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,.2)', marginBottom: 16, overflow: 'hidden' }, cardDivider: { borderTop: `1px solid ${colors.border}`, margin: 0 },
  createPostTop: { display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px 12px' }, createPostInput: { flex: 1, background: colors.light, borderRadius: 20, padding: '8px 16px', cursor: 'text' },
  createTextarea: { background: 'transparent', border: 'none', outline: 'none', width: '100%', resize: 'none', fontSize: 17, color: '#050505', fontFamily: 'inherit', lineHeight: 1.4 },
  createPostActions: { display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '8px 12px' }, cpActionBtn: { display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 15 },
  postBtn: { background: colors.gradient, color: '#fff', border: 'none', borderRadius: 6, padding: '6px 16px', fontWeight: 700, cursor: 'pointer', fontSize: 15 },
  mediaPreviewContainer: { padding: '12px 16px', borderBottom: `1px solid ${colors.border}` }, mediaPreviewHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  removeMediaBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#65676b' }, mediaPreview: { maxWidth: '100%', maxHeight: 200, borderRadius: 8 },
  uploadProgress: { margin: '8px 16px 12px' },
  postHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '12px 16px 0' }, postAuthorRow: { display: 'flex', alignItems: 'center' },
  postAuthorName: { fontWeight: 600, fontSize: 15, color: '#050505' }, postMeta: { fontSize: 13, color: '#65676b', display: 'flex', alignItems: 'center', gap: 4 },
  postContent: { padding: '10px 16px 12px', fontSize: 15, lineHeight: 1.5, color: '#050505' }, postMedia: { maxHeight: 500, overflow: 'hidden', display: 'flex', justifyContent: 'center', background: '#1a1a1a' },
  postMediaEl: { maxHeight: 500, width: '100%', objectFit: 'contain' }, postStats: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', borderBottom: `1px solid ${colors.border}` },
  statsLeft: { display: 'flex', alignItems: 'center', gap: 4 }, statsCount: { fontSize: 15, color: '#65676b' }, statsRight: { display: 'flex', gap: 0 }, statsLink: { fontSize: 15, color: '#65676b', cursor: 'pointer' },
  reactionCircle: { width: 20, height: 20, borderRadius: '50%', background: '#1877f2', border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 },
  
  // UPDATED INSTAGRAM STYLE ACTIONS
  postActions: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', borderTop: `1px solid ${colors.border}` },
  actionGroup: { display: 'flex', alignItems: 'center', gap: 16 },
  iconBtn: { background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#262626' },
  
  reactionPopup: { position: 'absolute', bottom: 'calc(100% + 12px)', left: -10, background: '#fff', borderRadius: 40, boxShadow: '0 2px 12px rgba(0,0,0,.2)', display: 'flex', padding: '6px 8px', gap: 4, zIndex: 300 },
  reactionOption: { background: 'none', border: 'none', cursor: 'pointer', padding: '6px', borderRadius: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', transition: 'transform .12s', position: 'relative' },
  
  commentItem: { display: 'flex', gap: 8, marginBottom: 12 }, commentBubble: { background: colors.light, borderRadius: 18, padding: '8px 12px', flex: 1 }, commentTime: { fontSize: 12, color: '#65676b' },
  sharePreview: { border: `1px solid ${colors.border}`, borderRadius: 8, padding: '10px 12px', marginTop: 12 },
  rightSidebar: { width: 280, flexShrink: 0, padding: '12px 8px', position: 'sticky', top: 56, height: 'calc(100vh - 56px)', overflowY: 'auto' },
  rsSectionTitle: { fontSize: 17, fontWeight: 700, color: '#65676b', padding: '4px 8px', marginBottom: 8 }, rsUserRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 4px', borderBottom: `1px solid ${colors.light}` },
  rsUserInfo: { flex: 1, minWidth: 0 }, rsUserName: { fontSize: 14, fontWeight: 600, color: '#050505' },
  rsUserMeta: { fontSize: 12, color: '#65676b' }, rsContactRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px', borderRadius: 8, cursor: 'pointer', position: 'relative' },
  rsContactName: { fontSize: 15, color: '#050505' }, rsEmpty: { fontSize: 14, color: '#65676b', textAlign: 'center', padding: '12px 0' },
  rsFooter: { fontSize: 12, color: '#65676b', padding: '8px', textAlign: 'center' }, onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, background: colors.secondary, borderRadius: '50%', border: '2px solid #fff' },
  emptyFeed: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 48, background: '#fff', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,.2)' }, modalHeader: { borderBottom: `1px solid ${colors.border}` },
};

export default NewsFeed;
