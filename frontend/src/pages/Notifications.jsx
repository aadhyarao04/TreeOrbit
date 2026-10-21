import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Bell, CheckCircle, Trash2 } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
    const { data } = await api.get('/notifications');
    return data;
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchNotifications();
        if (active) setNotifications(data);
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load notifications.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchNotifications]);

  const markRead = async (notification) => {
    try {
      const { data } = await api.patch(`/notifications/${notification._id}/read`);
      setNotifications((current) => current.map((item) => (
        item._id === data._id ? data : item
      )));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this notification.');
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(await fetchNotifications());
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not mark notifications as read.');
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      await api.delete(`/notifications/${notificationId}`);
      setNotifications((current) => current.filter((item) => item._id !== notificationId));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not dismiss this notification.');
    }
  };

  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  if (loading) {
    return <div className="py-16 text-center text-gray-600">Loading notificationsâ€¦</div>;
  }

  return (
    <main className="min-h-[60vh] bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-bold text-gray-900">
              <Bell aria-hidden="true" /> Notifications
              {unreadCount > 0 && (
                <span className="rounded-full bg-green-800 px-3 py-1 text-sm text-white">
                  {unreadCount} unread
                </span>
              )}
            </h1>
            <p className="mt-2 text-gray-600">Updates about reports, stewardship, and assigned maintenance work.</p>
          </div>
          {unreadCount > 0 && (
            <button type="button" onClick={markAllRead} className="font-semibold text-green-800 underline">
              Mark all as read
            </button>
          )}
        </header>

        {error && (
          <p role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-red-800">
            <AlertCircle size={18} /> {error}
          </p>
        )}

        <ul className="space-y-3">
          {notifications.map((notification) => (
            <li
              key={notification._id}
              className={`rounded-2xl border p-5 ${
                notification.readAt ? 'border-gray-200 bg-white' : 'border-green-200 bg-green-50'
              }`}
            >
              <div className="flex items-start gap-4">
                <CheckCircle className="mt-1 shrink-0 text-green-800" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-bold text-gray-900">{notification.title}</h2>
                    <time className="text-xs text-gray-500" dateTime={notification.createdAt}>
                      {new Date(notification.createdAt).toLocaleString()}
                    </time>
                  </div>
                  <p className="mt-1 text-sm text-gray-700">{notification.message}</p>
                  {notification.tree?.qrCodeId && (
                    <Link to={`/tree/${notification.tree.qrCodeId}`} className="mt-2 inline-block text-sm font-semibold text-green-800 underline">
                      View tree {notification.tree.qrCodeId}
                    </Link>
                  )}
                  {user?.role === 'officer' && notification.report && (
                    <Link to="/dashboard" className="ml-4 mt-2 inline-block text-sm font-semibold text-green-800 underline">
                      Review reports
                    </Link>
                  )}
                  {notification.type === 'maintenance' && (user?.role === 'officer' || user?.role === 'volunteer') && (
                    <Link to="/maintenance" className="ml-4 mt-2 inline-block text-sm font-semibold text-green-800 underline">
                      View maintenance tasks
                    </Link>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  {!notification.readAt && (
                    <button type="button" onClick={() => markRead(notification)} aria-label="Mark as read" className="rounded-lg p-2 text-green-800 hover:bg-white">
                      <CheckCircle size={18} />
                    </button>
                  )}
                  <button type="button" onClick={() => deleteNotification(notification._id)} aria-label="Dismiss notification" className="rounded-lg p-2 text-gray-500 hover:bg-white hover:text-red-700">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {!notifications.length && (
          <p className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-600">
            You do not have any notifications yet.
          </p>
        )}
      </div>
    </main>
  );
};

export default Notifications;
