export interface NotificationItem {
  id: number;
  workspace_client: number;
  post: number;
  notification_type: "post_submitted";
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}