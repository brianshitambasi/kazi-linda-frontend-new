import React, { useState, useEffect, useRef } from 'react';
import { FaEllipsisH, FaLink, FaTrash, FaFlag, FaShare } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import ShareMenu from './ShareMenu';
import { useAuth } from '../../context/AuthContext';
import API from '../../services/api';
import toast from 'react-hot-toast';

const PostMenu = ({ post, onDelete }) => {
  const { user } = useAuth();
  const [showMenu, setShowMenu] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const menuRef = useRef(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/post/${post._id}`);
    toast.success('Link copied to clipboard!');
    setShowMenu(false);
  };

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this post?")) {
      try {
        await API.delete(`/social/posts/${post._id}`);
        toast.success('Post deleted');
        if (onDelete) onDelete(post._id); // Updates the UI instantly
      } catch (err) {
        toast.error('Failed to delete post');
      }
    }
    setShowMenu(false);
  };

  const handleReport = () => {
    toast.success('Post reported to admins. Thank you.');
    setShowMenu(false);
  };

  const isOwner = user?._id === post.author?._id || user?.role === 'admin';

  return (
    <div style={{ position: 'relative' }} ref={menuRef}>
      <button 
        onClick={() => setShowMenu(!showMenu)} 
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: '#65676b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <FaEllipsisH size={18} />
      </button>

      {showMenu && (
        <div style={styles.menu}>
          <button style={styles.menuItem} onClick={handleCopyLink}>
            <FaLink size={14} /> Copy Link
          </button>
          <button style={styles.menuItem} onClick={() => { setShowShareMenu(true); setShowMenu(false); }}>
            <FaShare size={14} /> Share Post
          </button>
          
          {!isOwner && (
            <button style={{ ...styles.menuItem, color: '#e41e3f' }} onClick={handleReport}>
              <FaFlag size={14} /> Report Post
            </button>
          )}

          {isOwner && (
            <button style={{ ...styles.menuItem, color: '#e41e3f' }} onClick={handleDelete}>
              <FaTrash size={14} /> Delete Post
            </button>
          )}
        </div>
      )}

      <Modal show={showShareMenu} onHide={() => setShowShareMenu(false)} centered>
        <Modal.Header closeButton style={{ borderBottom: 'none' }}>
          <Modal.Title style={{ fontSize: 16, fontWeight: 600, width: '100%', textAlign: 'center' }}>Share Post</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: 0 }}>
          <ShareMenu 
            postUrl={`${window.location.origin}/post/${post._id}`} 
            postContent={post.content} 
            onClose={() => setShowShareMenu(false)} 
          />
        </Modal.Body>
      </Modal>
    </div>
  );
};

const styles = {
  menu: {
    position: 'absolute',
    top: '100%',
    right: 0,
    background: '#fff',
    borderRadius: 12,
    boxShadow: '0 4px 20px rgba(0,0,0,.15)',
    padding: '8px 0',
    minWidth: 180,
    zIndex: 500,
    display: 'flex',
    flexDirection: 'column'
  },
  menuItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 16px',
    background: 'none',
    border: 'none',
    width: '100%',
    textAlign: 'left',
    fontSize: 14,
    fontWeight: 600,
    color: '#050505',
    cursor: 'pointer',
    transition: 'background 0.2s'
  }
};

export default PostMenu;
