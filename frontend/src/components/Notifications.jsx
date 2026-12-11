
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Notifications.css";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch all notifications
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/notifications", {
        params: {
          page: 1,
          limit: 20,
        },
      });

      setNotifications(response.data.data || []);
      setUnreadCount(response.data.unreadCount || 0);

    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load notifications"
      );
    } finally {
      setLoading(false);
    }
  };

  // Mark single notification as read
  const markAsRead = async (id) => {
    try {
      await API.patch(`/notifications/${id}/read`, {});

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((count) => Math.max(0, count - 1));

    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update notification"
      );
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await API.patch("/notifications/read-all", {});

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);

    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update notifications"
      );
    }
  };

  // Delete notification
  const deleteNotification = async (id) => {
    try {
      const selected = notifications.find(
        (item) => item._id === id
      );

      await API.delete(`/notifications/${id}`);

      setNotifications((previous) =>
        previous.filter((item) => item._id !== id)
      );

      if (selected && !selected.isRead) {
        setUnreadCount((count) => Math.max(0, count - 1));
      }

    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete notification"
      );
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  return (
    <div className="notification-page">
      <div className="notification-header">
        <div>
          <h2>Notifications</h2>
          <p>{unreadCount} unread notifications</p>
        </div>

        <button
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
        >
          Mark all as read
        </button>
      </div>

      {error && (
        <p className="notification-error">{error}</p>
      )}

      {loading ? (
        <p>Loading notifications...</p>
      ) : notifications.length === 0 ? (
        <div className="notification-empty">
          <h3>No notifications</h3>
          <p>You are all caught up!</p>
        </div>
      ) : (
        <div className="notification-list">
          {notifications.map((item) => (
            <div
              key={item._id}
              className={`notification-item ${
                item.isRead ? "read" : "unread"
              }`}
            >
              <div className="notification-content">
                <div className="notification-title-row">
                  <h4>{item.title}</h4>

                  {!item.isRead && (
                    <span className="unread-dot" />
                  )}
                </div>

                <p>{item.message}</p>

                <small>
                  {new Date(item.createdAt).toLocaleString()}
                </small>

                {item.claimId && (
                  <p className="notification-claim">
                    Claim: {item.claimId.claimNumber}
                  </p>
                )}
              </div>

              <div className="notification-actions">
                {!item.isRead && (
                  <button
                    onClick={() => markAsRead(item._id)}
                  >
                    Mark read
                  </button>
                )}

                <button
                  className="delete-notification"
                  onClick={() =>
                    deleteNotification(item._id)
                  }
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        className="refresh-notifications"
        onClick={fetchNotifications}
        disabled={loading}
      >
        Refresh
      </button>
    </div>
  );
}
