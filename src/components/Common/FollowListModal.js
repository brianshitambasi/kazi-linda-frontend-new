import React from 'react';
import { Modal, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ClickableAvatar from './ClickableAvatar';
import FollowButton from './FollowButton';
import { useAuth } from '../../context/AuthContext';

const FollowListModal = ({ show, onHide, title, users, loading }) => {
  const { user: currentUser, token } = useAuth();

  return (
    <Modal show={show} onHide={onHide} centered className="follow-list-modal">
      <Modal.Header closeButton style={{ borderBottom: '1px solid #efefef' }}>
        <Modal.Title style={{ fontSize: 16, fontWeight: 700, width: '100%', textAlign: 'center' }}>
          {title}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ padding: 0, maxHeight: '400px', overflowY: 'auto' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <Spinner animation="border" size="sm" style={{ color: '#0095f6' }} />
          </div>
        ) : users.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#8e8e8e', fontSize: 14 }}>
            No users to show yet.
          </div>
        ) : (
          users.map(u => (
            <div key={u._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px' }}>
              <Link to={`/profile/${u._id}`} onClick={onHide} style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: '#000', flex: 1 }}>
                <ClickableAvatar userId={u._id} src={u.profilePicture} name={u.name} size={44} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</span>
                  <span style={{ fontSize: 13, color: '#8e8e8e' }}>{u.role || 'Member'}</span>
                </div>
              </Link>
              
              {/* Don't show follow button for yourself */}
              {currentUser?._id !== u._id && (
                <FollowButton userId={u._id} token={token} />
              )}
            </div>
          ))
        )}
      </Modal.Body>
    </Modal>
  );
};

export default FollowListModal;
