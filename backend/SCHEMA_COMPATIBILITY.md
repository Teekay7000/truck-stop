# Database compatibility notes

This backend package expects the PostgreSQL schema already used by the project. The uploaded archive did not contain the SQL schema file, so this document records the table and column names referenced by the Python code. Compare these against the current database schema before running the new endpoints.

## Tables used by the new modules

- `facilities`: `facility_id`, `truck_stop_id`, `facility_name`, `description`, `is_available`
- `services`: `service_id`, `truck_stop_id`, `service_name`, `description`, `price`, `is_available`
- `service_orders`: `service_order_id`, `driver_id`, `truck_stop_id`, `booking_id`, `order_status`, `created_at`
- `service_order_items`: `service_order_item_id`, `service_order_id`, `service_id`, `quantity`, `unit_price`, `subtotal`
- `payments`: `payment_id`, `booking_id`, `service_order_id`, `amount`, `payment_reference`, `payment_method`, `payment_status`
- `notifications`: `notification_id`, `user_id`, `title`, `message`, `type`, `is_read`
- `audit_logs`: `audit_log_id`, `user_id`, `action`, `entity_type`, `entity_id`, `description`, `ip_address`, `created_at`

## Existing tables used by administrator endpoints

The administrator modules also expect the existing `users`, `user_roles`, `roles`, `drivers`, `trucks`, `companies`, `truck_stops`, `parking_spaces`, and `bookings` tables and the columns referenced in the current backend code.

## Important constraints

The database should enforce:

- The two roles `driver` and `system_admin`.
- A unique user-role assignment where the project schema specifies one role per user.
- Valid foreign keys between service orders, drivers, truck stops and optional bookings.
- Valid foreign keys between service order items and services.
- A payment linked to exactly one booking or service order.
- Valid payment and service-order status values.
- Valid foreign keys for notifications and audit logs.

Do not run a fresh `CREATE TABLE` script against an existing database. Check the existing schema first and apply only reviewed, additive changes if any are required.
