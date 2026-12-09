import React from 'react';
import { useStory } from '../../context/StoryContext';

const ClickableAvatar = ({ 
  userId, 
  src, 
  name,
  size = 40, 
  className = '', 
  showOnline = false, 
  isOnline = false, 
  style = {}, 
  onClick,
  asLink = true 
}) => {
  const { hasStory } = useStory();
  const userHasStory = hasStory(userId);

  const avatarStyles = {
    cursor: onClick ? 'pointer' : (asLink && userId ? 'pointer' : 'default'),
    objectFit: 'cover',
    width: size,
    height: size,
    borderRadius: '50%',
    ...style
  };

  const getInitials = () => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    }
    return 'U';
  };

  const avatarContent = src && src !== '' ? (
    <img
      src={src}
      alt="Profile"
      style={{ ...avatarStyles, border: '2px solid white' }}
      className={className}
      onError={(e) => {
        e.target.style.display = 'none';
        if (e.target.nextSibling) {
          e.target.nextSibling.style.display = 'flex';
        }
      }}
    />
  ) : (
    <div style={{
      ...avatarStyles,
      background: `linear-gradient(135deg, #0095f6 0%, #0077b5 100%)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff',
      fontWeight: 'bold',
      fontSize: size * 0.4,
      border: '2px solid white'
    }}>
      {getInitials()}
    </div>
  );

  const onlineIndicator = showOnline && isOnline && (
    <span style={styles.onlineIndicator} />
  );

  const AvatarWrapper = () => (
    <div style={styles.container}>
      {/* STORY RING */}
      <div style={{
        padding: userHasStory ? '2.5px' : '0',
        background: userHasStory ? 'linear-gradient(45deg, #0095f6, #0077b5, #f1c40f)' : 'transparent',
        borderRadius: '50%',
        display: 'inline-block'
      }}>
        {avatarContent}
      </div>
      {onlineIndicator}
    </div>
  );

  if (onClick) {
    return <div onClick={onClick} style={{ cursor: 'pointer' }}><AvatarWrapper /></div>;
  }

  if (!asLink || !userId) {
    return <AvatarWrapper />;
  }

  return (
    <a href={`/profile/${userId}`} style={styles.link} onClick={(e) => {
      e.preventDefault();
      window.location.href = `/profile/${userId}`;
    }}>
      <AvatarWrapper />
    </a>
  );
};

const styles = {
  link: { textDecoration: 'none', cursor: 'pointer' },
  container: { position: 'relative', display: 'inline-block' },
  onlineIndicator: {
    position: 'absolute',
    bottom: '0px',
    right: '0px',
    width: '12px',
    height: '12px',
    backgroundColor: '#31a24c',
    borderRadius: '50%',
    border: '2px solid white',
    zIndex: 1,
  },
};

export default ClickableAvatar;
