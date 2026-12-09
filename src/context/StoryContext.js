import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { useAuth } from './AuthContext';

const StoryContext = createContext();

export const StoryProvider = ({ children }) => {
  const { token, user } = useAuth();
  const [activeStoryUserIds, setActiveStoryUserIds] = useState([]);

  const fetchActiveStories = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('https://kazi-linda.onrender.com/api/stories', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        // Extract all user IDs who have an active story
        const userIds = data.map(group => group.user?._id).filter(Boolean);
        setActiveStoryUserIds(userIds);
      }
    } catch (err) {
      console.error('Error fetching active stories:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchActiveStories();
    const interval = setInterval(fetchActiveStories, 60000); // Poll every 60s
    return () => clearInterval(interval);
  }, [fetchActiveStories]);

  const hasStory = (userId) => {
    if (!userId) return false;
    return activeStoryUserIds.includes(userId);
  };

  return (
    <StoryContext.Provider value={{ hasStory, fetchActiveStories }}>
      {children}
    </StoryContext.Provider>
  );
};

export const useStory = () => useContext(StoryContext);
