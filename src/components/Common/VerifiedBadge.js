import React from 'react';
import { FaCheck } from 'react-icons/fa';

const VerifiedBadge = ({ size = 18, tooltip = "Verified Employer" }) => {
  return (
    <span 
      title={tooltip}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: '#0095f6',
        color: 'white',
        fontSize: size * 0.6,
        marginLeft: 6,
        verticalAlign: 'middle',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        cursor: 'help'
      }}
    >
      <FaCheck strokeWidth={2} />
    </span>
  );
};

export default VerifiedBadge;
