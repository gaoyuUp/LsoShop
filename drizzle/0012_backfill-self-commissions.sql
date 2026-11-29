-- 自购订单同样按利润计入佣金：补齐历史自购订单的佣金快照和已成交佣金流水
SET @commission_rate = COALESCE((SELECT CAST(`value` AS DECIMAL(10,2)) FROM `settings` WHERE `key` = 'promo_commission_rate' LIMIT 1), 100);--> statement-breakpoint
UPDATE `orders`
SET `commission_cents` = GREATEST(0, ROUND((`unit_price_cents` - `cost_price_cents`) * @commission_rate / 100)) * `quantity`
WHERE `order_type` = 'self'
  AND `commission_cents` = 0
  AND `cost_price_cents` > 0
  AND `unit_price_cents` > `cost_price_cents`
  AND `status` IN ('pending', 'paid', 'delivered');--> statement-breakpoint
INSERT INTO `commissions` (`order_id`, `affiliate_id`, `order_no`, `amount_cents`, `cost_cents`, `status`, `settled_at`)
SELECT
  o.`id`,
  o.`affiliate_id`,
  o.`order_no`,
  o.`commission_cents`,
  o.`cost_price_cents`,
  CASE WHEN o.`status` = 'delivered' THEN 'settled' ELSE 'pending' END,
  CASE WHEN o.`status` = 'delivered' THEN COALESCE(o.`delivered_at`, o.`paid_at`, NOW()) ELSE NULL END
FROM `orders` o
WHERE o.`order_type` = 'self'
  AND o.`status` IN ('paid', 'delivered')
  AND o.`affiliate_id` IS NOT NULL
  AND o.`commission_cents` > 0
  AND NOT EXISTS (SELECT 1 FROM `commissions` c WHERE c.`order_id` = o.`id`);
