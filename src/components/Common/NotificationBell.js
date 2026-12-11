import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { FaBell, FaCheckCircle, FaUserPlus, FaBriefcase, FaEnvelope } from 'react-icons/fa';
import moment from 'moment';
import toast from 'react-hot-toast';
import API from '../../services/api'; // Using the axios instance

const NotificationBell = () => {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('All');
  const dropdownRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('https://kazi-linda.onrender.com/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
         // Render is likely waking up or there's a temporary network blip
         return; 
      }
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [token, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllAsRead = async () => {
    try {
      await API.put('/notifications/read-all');
      fetchNotifications();
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  // FIX: Follow back using standard follow endpoint, then delete notification
  const handleFollowBack = async (e, senderId, notificationId) => {
    e.stopPropagation();
    try {
      await API.post('/social/follow', { followingId: senderId });
      toast.success('Followed back!');
    } catch (err) {
      if (err.response?.data?.message === 'Already following') {
         toast.success('You are already following them');
      } else {
         toast.error('Failed to follow back');
         return; // Don't delete notification if it failed
      }
    }
    // Remove the notification after following
    await API.delete(`/notifications/${notificationId}`);
    fetchNotifications();
  };

  // FIX: Delete button for notifications
  const handleDeleteNotification = async (e, notificationId) => {
    e.stopPropagation();
    try {
      await API.delete(`/notifications/${notificationId}`);
      toast.success('Notification removed');
      fetchNotifications();
    } catch (err) {
      toast.error('Failed to delete notification');
    }
  };

  const getIcon = (type) => {
    switch(type) {
      case 'follow': return <FaUserPlus size={24} color="#fff" />;
      case 'follow_accept': return <FaCheckCircle size={24} color="#fff" />;
      case 'job_application': return <FaBriefcase size={24} color="#fff" />;
      case 'message': return <FaEnvelope size={24} color="#fff" />;
      default: return <FaBell size={24} color="#fff" />;
    }
  };

  const filteredNotifications = notifications.filter(notif => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Follows') return notif.type === 'follow' || notif.type === 'follow_accept';
    if (activeTab === 'Messages') return notif.type === 'message';
    if (activeTab === 'Jobs') return notif.type.includes('job') || notif.type.includes('application');
    return true;
  });

  if (!token) return null;

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        style={styles.bellButton}
        title="Notifications"
      >
        <div style={styles.iconInner}>
          <FaBell size={18} color="#050505" />
        </div>
        {unreadCount > 0 && (
          <span style={styles.badge}>{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {showDropdown && (
        <div style={styles.dropdown}>
          <div style={styles.dropdownHeader}>
            <span style={{ fontSize: 20, fontWeight: 800 }}>Notifications</span>
            {unreadCount > 0 && (
              <button onClick={markAllAsRead} style={styles.markAllBtn}>
                Mark all as read
              </button>
            )}
          </div>

          <div style={styles.tabsContainer}>
            {['All', 'Follows', 'Messages', 'Jobs'].map(tab => (
              <button 
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  ...styles.tabBtn,
                  background: activeTab === tab ? '#000' : '#efefef',
                  color: activeTab === tab ? '#fff' : '#000',
                }}
              >
                {tab}
              </button>
            ))}
          </div>
          
          <div style={styles.notificationList}>
            {loading ? (
              <div style={styles.empty}>Loading...</div>
            ) : filteredNotifications.length === 0 ? (
              <div style={styles.empty}>No notifications yet</div>
            ) : (
              <>
                <div style={styles.timeGroup}>This Month</div>
                {filteredNotifications.map(notif => (
                  <div
                    key={notif._id}
                    style={{ ...styles.notificationItem, background: notif.isRead ? '#fff' : '#f0f8ff' }}
                  >
                    <div style={styles.avatarContainer}>
                      <div style={{ ...styles.avatarPlaceholder, background: notif.type === 'follow' ? '#0095f6' : '#f39c12' }}>
                        {getIcon(notif.type)}
                      </div>
                    </div>

                    <div style={styles.notificationContent}>
                      <div style={styles.notificationText}>
                        <strong>{notif.title}</strong>
                        <div style={{ fontSize: 14, color: '#65676b', marginTop: 2 }}>{notif.message}</div>
                        <div style={{ fontSize: 12, color: '#8e8e8e', marginTop: 4 }}>
                          {moment(notif.createdAt).fromNow()}
                        </div>
                      </div>

                      {/* FIXED: Buttons now work perfectly */}
                      {notif.type === 'follow' && notif.data?.senderId && (
                        <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                          <button
                            onClick={(e) => handleFollowBack(e, notif.data.senderId, notif._id)}
                            style={styles.primaryBtn}
                          >
                            Follow Back
                          </button>
                          <button
                            onClick={(e) => handleDeleteNotification(e, notif._id)}
                            style={styles.secondaryBtn}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  bellButton: { position: 'relative', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 },
  iconInner: { width: 40, height: 40, borderRadius: '50%', background: '#efefef', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -2, right: -2, background: '#ff3040', color: '#fff', borderRadius: 10, fontSize: 11, fontWeight: 700, padding: '1px 5px', minWidth: 18, textAlign: 'center' },
  
  dropdown: { position: 'absolute', top: 'calc(100% + 8px)', right: 0, width: 420, maxHeight: 600, background: '#fff', borderRadius: 16, boxShadow: '0 4px 24px rgba(0,0,0,.15)', zIndex: 400, overflow: 'hidden', display: 'flex', flexDirection: 'column' },
  
  dropdownHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px 8px' },
  markAllBtn: { background: 'none', border: 'none', color: '#0095f6', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  
  tabsContainer: { display: 'flex', gap: 8, padding: '0 20px 12px', overflowX: 'auto' },
  tabBtn: { padding: '6px 14px', borderRadius: 20, border: 'none', fontSize: 14, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' },
  
  notificationList: { flex: 1, overflowY: 'auto' },
  timeGroup: { fontSize: 16, fontWeight: 700, padding: '12px 20px 8px', color: '#000' },
  
  notificationItem: { display: 'flex', padding: '12px 20px', borderBottom: '1px solid #efefef', cursor: 'pointer', transition: 'background 0.2s' },
  avatarContainer: { marginRight: 12, flexShrink: 0 },
  avatarPlaceholder: { width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  
  notificationContent: { flex: 1 },
  notificationText: { fontSize: 14, color: '#000', lineHeight: 1.4 },
  
  primaryBtn: { background: '#0095f6', color: '#fff', border: 'none', padding: '6px 16px', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer' },
  secondaryBtn: { background: '#efefef', color: '#000', border: 'none', padding: '6px 16px', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer' },
  
  empty: { textAlign: 'center', padding: 40, color: '#65676b' }
};

export default NotificationBell;
