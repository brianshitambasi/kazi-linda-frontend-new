import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Spinner } from 'react-bootstrap';
import { FaUserCircle, FaEye, FaTimes } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import moment from 'moment';

const StoryViewer = ({ stories, onClose }) => {
  const { token, user } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const [viewersList, setViewersList] = useState([]);
  const [loadingViewers, setLoadingViewers] = useState(false);
  
  const currentStory = stories[currentIndex];
  const isOwner = currentStory?.user?._id === user?._id;

  const goToNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  // Handle auto-play progress
  useEffect(() => {
    if (!isPaused && currentStory) {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            goToNext();
            return 0;
          }
          return prev + 2;
        });
      }, 100);
      return () => clearInterval(interval);
    }
  }, [isPaused, currentStory, goToNext]);

  // Record view in database when story changes (if not owner)
  useEffect(() => {
    if (currentStory && token && !isOwner) {
      fetch(`https://kazi-linda.onrender.com/api/stories/${currentStory._id}/view`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      }).catch(err => console.error('Failed to record view:', err));
    }
    setProgress(0);
  }, [currentIndex, currentStory, token, isOwner]);

  const goToPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setProgress(0);
    }
  };

  const handleReaction = async (type) => {
    try {
      await fetch(`https://kazi-linda.onrender.com/api/stories/${currentStory._id}/react`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ type })
      });
      toast.success(`Reacted with ${type}!`);
    } catch (err) {
      toast.error('Failed to react');
    }
  };

  const fetchViewers = async () => {
    if (!isOwner) return;
    setLoadingViewers(true);
    try {
      // Assuming your backend populates views or has a specific endpoint
      const res = await fetch(`https://kazi-linda.onrender.com/api/stories/${currentStory._id}/viewers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setViewersList(data);
      } else {
        // Fallback if the endpoint doesn't exist yet, use the views array if populated
        setViewersList(currentStory.views || []);
      }
    } catch (err) {
      console.error(err);
      setViewersList(currentStory.views || []);
    } finally {
      setLoadingViewers(false);
      setShowViewers(true);
    }
  };

  if (!currentStory) return null;

  return (
    <Modal show={true} fullscreen={true} onHide={onClose} className="story-viewer">
      <Modal.Body className="p-0">
        <div className="story-container">
          
          {/* SEGMENTED PROGRESS BARS */}
          <div className="story-progress-bars">
            {stories.map((story, idx) => (
              <div key={idx} className="progress-segment">
                <div 
                  className="progress-fill" 
                  style={{ 
                    width: idx === currentIndex ? `${progress}%` : (idx < currentIndex ? '100%' : '0%'),
                    transition: idx === currentIndex ? 'width 0.1s linear' : 'none'
                  }} 
                />
              </div>
            ))}
          </div>
          
          <div className="story-header">
            <div className="story-user">
              {currentStory.user?.profilePicture ? (
                <img src={currentStory.user.profilePicture} alt="User" className="story-avatar" />
              ) : (
                <FaUserCircle size={40} />
              )}
              <div>
                <strong>{currentStory.user?.name}</strong>
                <div className="text-muted small" style={{ color: '#ccc' }}>{moment(currentStory.createdAt).fromNow()}</div>
              </div>
            </div>
            <div className="story-actions">
              <button className="story-reaction" onClick={() => handleReaction('like')}>❤️</button>
              <button className="story-close" onClick={onClose}>✕</button>
            </div>
          </div>
          
          <div className="story-content" onClick={() => setIsPaused(!isPaused)}>
            {currentStory.mediaType === 'video' ? (
              <video src={currentStory.media} autoPlay muted={false} className="story-media" onEnded={goToNext} />
            ) : (
              <img src={currentStory.media} alt="Story" className="story-media" />
            )}
          </div>
          
          {currentStory.caption && (
            <div className="story-caption">
              <p>{currentStory.caption}</p>
            </div>
          )}
          
          <div className="story-nav">
            <div className="story-nav-left" onClick={(e) => { e.stopPropagation(); goToPrev(); }} />
            <div className="story-nav-right" onClick={(e) => { e.stopPropagation(); goToNext(); }} />
          </div>
          
          {/* VIEWERS LIST BUTTON (Only for Owner) */}
          <div className="story-stats">
            {isOwner ? (
              <button onClick={fetchViewers} className="viewers-btn">
                <FaEye /> {currentStory.views?.length || 0} views
              </button>
            ) : (
              <span><FaEye /> {currentStory.views?.length || 0}</span>
            )}
          </div>

          {/* VIEWERS MODAL */}
          {showViewers && (
            <div className="viewers-overlay">
              <div className="viewers-panel">
                <div className="viewers-header">
                  <h4>Viewers ({viewersList.length})</h4>
                  <button onClick={() => setShowViewers(false)}><FaTimes /></button>
                </div>
                <div className="viewers-list">
                  {loadingViewers ? (
                    <Spinner animation="border" size="sm" />
                  ) : viewersList.length === 0 ? (
                    <p>No views yet.</p>
                  ) : (
                    viewersList.map((viewer, i) => (
                      <div key={i} className="viewer-item">
                        {viewer.profilePicture ? (
                          <img src={viewer.profilePicture} alt="viewer" className="viewer-avatar" />
                        ) : (
                          <FaUserCircle size={32} />
                        )}
                        <span>{viewer.name || 'User'}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </Modal.Body>
      
      <style>{`
        .story-viewer .modal-content { background: black; }
        .story-container { position: relative; height: 100vh; background: black; display: flex; flex-direction: column; }
        
        /* Segmented Progress Bars */
        .story-progress-bars { position: absolute; top: 10px; left: 10px; right: 10px; display: flex; gap: 4px; z-index: 20; }
        .progress-segment { flex: 1; height: 3px; background: rgba(255,255,255,0.3); border-radius: 2px; overflow: hidden; }
        .progress-fill { height: 100%; background: #fff; }
        
        .story-header { position: absolute; top: 30px; left: 20px; right: 20px; display: flex; justify-content: space-between; align-items: center; z-index: 10; color: white; }
        .story-user { display: flex; align-items: center; gap: 12px; }
        .story-avatar { width: 40px; height: 40px; border-radius: 50%; border: 2px solid #0095f6; object-fit: cover; }
        .story-actions { display: flex; gap: 16px; }
        .story-reaction, .story-close { background: rgba(0,0,0,0.5); border: none; color: white; font-size: 20px; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: transform 0.2s; }
        .story-reaction:hover, .story-close:hover { transform: scale(1.1); background: rgba(0,0,0,0.7); }
        .story-content { flex: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; }
        .story-media { max-width: 100%; max-height: 90vh; object-fit: contain; }
        .story-caption { position: absolute; bottom: 80px; left: 20px; right: 20px; background: rgba(0,0,0,0.5); padding: 12px; border-radius: 10px; color: white; text-align: center; }
        .story-nav { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; z-index: 5; }
        .story-nav-left, .story-nav-right { flex: 1; cursor: pointer; }
        .story-stats { position: absolute; bottom: 20px; left: 20px; z-index: 20; }
        .viewers-btn { background: rgba(0,0,0,0.5); border: none; color: white; padding: 8px 16px; border-radius: 20px; font-size: 14px; display: flex; align-items: center; gap: 8px; cursor: pointer; }
        
        /* Viewers Overlay */
        .viewers-overlay { position: absolute; bottom: 0; left: 0; right: 0; height: 50vh; background: white; border-radius: 20px 20px 0 0; z-index: 50; display: flex; flex-direction: column; }
        .viewers-header { display: flex; justify-content: space-between; align-items: center; padding: 16px; border-bottom: 1px solid #eee; }
        .viewers-header h4 { margin: 0; font-weight: bold; }
        .viewers-header button { background: none; border: none; font-size: 20px; cursor: pointer; }
        .viewers-list { flex: 1; overflow-y: auto; padding: 16px; }
        .viewer-item { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
        .viewer-avatar { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; }
      `}</style>
    </Modal>
  );
};

export default StoryViewer;
