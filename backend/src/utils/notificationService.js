
const Notification = require("../model/Notification");

const createNotification = async ({
  organizationId,
  userId,
  claimId = null,
  title,
  message,
  type = "GENERAL",
}) => {
  if (!userId) return null;

  return Notification.create({
    organizationId,
    userId,
    claimId,
    title,
    message,
    type,
  });
};

const createManyNotifications = async (
  notifications
) => {
  const validNotifications = notifications.filter(
    (item) => item.userId
  );

  if (!validNotifications.length) return [];

  return Notification.insertMany(validNotifications);
};

module.exports = {
  createNotification,
  createManyNotifications,
};
