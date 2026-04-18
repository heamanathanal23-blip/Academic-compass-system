import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { notificationService } from '@/services/notificationService';
import { useAuth } from './AuthContext';

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: Date | string;
  read: boolean;
}

interface NotificationContextType {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  removeNotification: (id: string) => void;
  markAsRead: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!user?.id) {
      setNotifications([]);
      return;
    }

    let cancelled = false;

    void notificationService.getMyNotifications().then((items) => {
      if (cancelled) return;
      setNotifications(
        items.map((item) => ({
          id: String(item._id || item.id),
          type: (item.type as Notification["type"]) || "info",
          title: String(item.title || "Notification"),
          message: String(item.message || ""),
          timestamp: String(item.createdAt || new Date().toISOString()),
          read: Boolean(item.read),
        }))
      );
    });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const id = Date.now().toString();
    const newNotification: Notification = {
      ...notification,
      id,
      timestamp: new Date(),
      read: false,
    };

    setNotifications(prev => [newNotification, ...prev]);

    if (user?.id) {
      void notificationService.create({
        userId: user.id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
      });
    }

    // Auto-remove after 5 seconds for success/info
    if (notification.type === 'success' || notification.type === 'info') {
      setTimeout(() => {
        removeNotification(id);
      }, 5000);
    }
  }, [user?.id]);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
    void notificationService.markAsRead(id);
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, addNotification, removeNotification, markAsRead, clearAll }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within NotificationProvider');
  }
  return context;
};
