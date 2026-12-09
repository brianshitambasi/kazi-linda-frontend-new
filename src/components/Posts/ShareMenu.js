import React from 'react';
import { FaWhatsapp, FaFacebook, FaTwitter, FaTelegram, FaLinkedin, FaShareAlt } from 'react-icons/fa';
import toast from 'react-hot-toast';

const ShareMenu = ({ postUrl, postContent, onClose }) => {
  const encodedUrl = encodeURIComponent(postUrl);
  const encodedText = encodeURIComponent(postContent || 'Check out this post on KaziLinda!');

  const shareLinks = {
    whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
  };

  const handleShare = (platform) => {
    window.open(shareLinks[platform], '_blank', 'width=600,height=400');
    if (onClose) onClose();
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'KaziLinda Post',
          text: postContent,
          url: postUrl,
        });
        if (onClose) onClose();
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      navigator.clipboard.writeText(postUrl);
      toast.success('Link copied to clipboard!');
      if (onClose) onClose();
    }
  };

  const iconStyle = { fontSize: 28, cursor: 'pointer', transition: 'transform 0.2s' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '20px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
        <FaWhatsapp style={{ ...iconStyle, color: '#25D366' }} onClick={() => handleShare('whatsapp')} title="Share on WhatsApp" />
        <FaFacebook style={{ ...iconStyle, color: '#1877F2' }} onClick={() => handleShare('facebook')} title="Share on Facebook" />
        <FaTwitter style={{ ...iconStyle, color: '#1DA1F2' }} onClick={() => handleShare('twitter')} title="Share on X" />
        <FaTelegram style={{ ...iconStyle, color: '#0088cc' }} onClick={() => handleShare('telegram')} title="Share on Telegram" />
        <FaLinkedin style={{ ...iconStyle, color: '#0A66C2' }} onClick={() => handleShare('linkedin')} title="Share on LinkedIn" />
      </div>
      <button 
        onClick={handleNativeShare} 
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px', borderRadius: 8, border: 'none', background: '#0095f6', color: '#fff', fontWeight: 'bold', cursor: 'pointer', fontSize: 15 }}
      >
        <FaShareAlt /> Share via App...
      </button>
    </div>
  );
};

export default ShareMenu;
