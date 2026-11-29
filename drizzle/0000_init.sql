-- Baseline schema squashed from migrations 0000-0012.
SET FOREIGN_KEY_CHECKS=0;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `admins` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `username` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '管理员用户名',
  `password_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '管理员密码哈希',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admins_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='后台管理员账号';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `affiliate_clicks` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `affiliate_id` int NOT NULL COMMENT '归因代理 ID',
  `price_code_id` int DEFAULT NULL COMMENT '价位码 ID，空表示代理主价格',
  `src` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '推广渠道来源',
  `visitor_key` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '匿名访客标识',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `is_self` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否代理本人访问',
  PRIMARY KEY (`id`),
  KEY `idx_clicks_affiliate` (`affiliate_id`,`created_at`),
  KEY `idx_clicks_visitor` (`visitor_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='推广链接访问记录';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `affiliate_email_codes` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '接收验证码的邮箱',
  `code` varchar(12) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '邮箱验证码',
  `purpose` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'activate' COMMENT '验证码用途：activate 开通 / login 登录',
  `expires_at` datetime(3) NOT NULL COMMENT '验证码过期时间',
  `attempts` int NOT NULL DEFAULT '0' COMMENT '已尝试次数',
  `used_at` datetime(3) DEFAULT NULL COMMENT '验证码使用时间',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_email_code_email` (`email`,`purpose`),
  KEY `idx_email_code_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='代理邮箱验证码';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `affiliate_invites` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `code` varchar(24) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '邀请码',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unused' COMMENT '邀请码状态：unused / used / disabled',
  `expires_at` datetime(3) DEFAULT NULL COMMENT '过期时间/会员到期时间',
  `affiliate_id` int DEFAULT NULL COMMENT '开通后关联的代理 ID',
  `used_email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '使用该邀请码的邮箱',
  `used_at` datetime(3) DEFAULT NULL COMMENT '使用时间',
  `remark` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '备注',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_invite_code` (`code`),
  KEY `idx_invites_status` (`status`),
  KEY `idx_invites_affiliate` (`affiliate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='代理邀请码';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `affiliate_login_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `affiliate_id` int NOT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ip` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `country_code` varchar(8) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `country_name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `region` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `city` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `isp` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `user_agent` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `method` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'login',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_login_logs_affiliate` (`affiliate_id`,`created_at`),
  KEY `idx_login_logs_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `affiliate_pricing` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `affiliate_id` int NOT NULL COMMENT '归因代理 ID',
  `variant_id` int NOT NULL COMMENT '商品规格 ID',
  `price_cents` int NOT NULL COMMENT '售价（分）',
  `price_code_id` int DEFAULT NULL COMMENT '价位码 ID，空表示代理主价格',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_affiliate_price` (`affiliate_id`,`variant_id`,`price_code_id`),
  KEY `idx_price_variant` (`variant_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='代理客户价';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `affiliates` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '代理登录邮箱',
  `code` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '代理推广码',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active' COMMENT '代理状态：active / disabled',
  `wechat` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '代理微信号',
  `wechat_qr` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '代理微信二维码地址',
  `qq` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '代理 QQ',
  `telegram` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '代理 Telegram',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  `nickname` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '代理展示名',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_affiliates_email` (`email`),
  UNIQUE KEY `uk_affiliates_code` (`code`),
  KEY `idx_affiliates_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='代理账号';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `commissions` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `order_id` bigint NOT NULL COMMENT '关联订单 ID',
  `affiliate_id` int NOT NULL COMMENT '归因代理 ID',
  `order_no` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '订单号快照',
  `amount_cents` int NOT NULL COMMENT '金额（分）',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' COMMENT '佣金状态：pending / settled / withdrawn / revoked',
  `settled_at` datetime(3) DEFAULT NULL COMMENT '佣金结算时间',
  `revoke_reason` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '佣金撤销原因',
  `revoked_at` datetime(3) DEFAULT NULL COMMENT '佣金撤销时间',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  `cost_cents` int NOT NULL DEFAULT '0' COMMENT '佣金对应的成本价快照（分）',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_commission_order` (`order_id`),
  KEY `idx_commission_affiliate` (`affiliate_id`,`status`),
  KEY `idx_commission_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='佣金流水';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `customer_bindings` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `affiliate_id` int NOT NULL COMMENT '归因代理 ID',
  `customer_email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '客户邮箱',
  `remark` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '备注',
  `bound_at` datetime(3) NOT NULL COMMENT '绑定时间',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  `repeat_buy` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否已产生复购',
  `expires_at` datetime(3) DEFAULT NULL COMMENT '过期时间/会员到期时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_binding_email` (`customer_email`),
  KEY `idx_binding_affiliate` (`affiliate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='客户永久绑定关系';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `customer_entitlements` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `affiliate_id` int NOT NULL COMMENT '归因代理 ID',
  `customer_email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '客户邮箱',
  `order_id` int NOT NULL COMMENT '关联订单 ID',
  `order_no` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '订单号快照',
  `product_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '商品名称快照',
  `variant_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '规格名称快照',
  `expires_at` datetime(3) NOT NULL COMMENT '过期时间/会员到期时间',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active' COMMENT '权益状态：active / expired / ended',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_entitlement_order` (`order_id`),
  KEY `idx_entitlement_affiliate` (`affiliate_id`),
  KEY `idx_entitlement_email` (`customer_email`),
  KEY `idx_entitlement_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='客户会员权益与到期时间';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `email_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `order_id` bigint DEFAULT NULL COMMENT '关联订单 ID',
  `to_email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '收件邮箱',
  `subject` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '邮件主题',
  `html` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '邮件 HTML 内容',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '邮件状态：sent / failed / skipped',
  `error` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '发送失败原因',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_email_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='邮件发送记录';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `inventory_items` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `variant_id` int NOT NULL COMMENT '商品规格 ID',
  `content` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '交付内容/卡密',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'available' COMMENT '库存状态：available / locked / sold',
  `order_id` bigint DEFAULT NULL COMMENT '关联订单 ID',
  `sold_at` datetime(3) DEFAULT NULL COMMENT '售出时间',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_inventory_variant_status` (`variant_id`,`status`),
  KEY `idx_inventory_order` (`order_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='库存与交付内容';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `orders` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `order_no` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '订单号快照',
  `token_hash` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '订单查询口令的 SHA-256 哈希',
  `email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '买家收件邮箱',
  `product_id` int NOT NULL COMMENT '下单时商品 ID 快照',
  `variant_id` int NOT NULL COMMENT '下单时规格 ID 快照',
  `product_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '商品名称快照',
  `variant_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '规格名称快照',
  `product_image` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '下单时商品图片快照',
  `unit_price_cents` int NOT NULL COMMENT '实际成交单价（分）',
  `quantity` int NOT NULL COMMENT '购买数量',
  `total_cents` int NOT NULL COMMENT '订单总金额（分）',
  `delivery_mode` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'auto' COMMENT '交付方式：auto 自动发货 / manual 人工发货',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' COMMENT '订单状态',
  `payment_method` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'alipay' COMMENT '支付方式',
  `trade_no` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '支付渠道交易号',
  `delivery_content` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT '交付内容快照',
  `email_status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'none' COMMENT '交付邮件状态',
  `admin_remark` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '后台备注',
  `client_ip` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '下单客户端 IP',
  `expires_at` datetime(3) NOT NULL COMMENT '过期时间/会员到期时间',
  `paid_at` datetime(3) DEFAULT NULL COMMENT '付款时间',
  `delivered_at` datetime(3) DEFAULT NULL COMMENT '发货时间',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  `order_type` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'normal' COMMENT '订单类型：normal 普通 / self 代理自购 / affiliate 代理推广',
  `affiliate_id` int DEFAULT NULL COMMENT '归因代理 ID',
  `affiliate_code` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '推广码快照',
  `price_code_value` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '价位码值快照',
  `src` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '推广渠道来源',
  `system_price_cents` int NOT NULL DEFAULT '0' COMMENT '系统公开价快照（分）',
  `cost_price_cents` int NOT NULL DEFAULT '0' COMMENT '代理成本价快照（分）',
  `commission_cents` int NOT NULL DEFAULT '0' COMMENT '本单佣金（分）',
  `validity_days` int NOT NULL DEFAULT '0' COMMENT '下单时会员有效期快照（天），0 表示永久',
  `buyer_input_label` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `buyer_input` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_orders_no` (`order_no`),
  KEY `idx_orders_status` (`status`),
  KEY `idx_orders_email` (`email`),
  KEY `idx_orders_created` (`created_at`),
  KEY `idx_orders_affiliate` (`affiliate_id`),
  KEY `idx_orders_type` (`order_type`),
  KEY `idx_orders_src` (`src`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单主表';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `price_codes` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `affiliate_id` int NOT NULL COMMENT '归因代理 ID',
  `name` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '价位码名称',
  `code` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '价位码',
  `active` tinyint(1) NOT NULL DEFAULT '1' COMMENT '是否启用',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_price_code_value` (`code`),
  KEY `idx_price_code_affiliate` (`affiliate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='代理价位码';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `product_categories` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `name` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '分类名称',
  `slug` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'URL 唯一标识',
  `sort` int NOT NULL DEFAULT '0' COMMENT '排序值，越小越靠前',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_categories_slug` (`slug`),
  UNIQUE KEY `uk_categories_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品分类';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `product_variants` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `product_id` int NOT NULL COMMENT '商品 ID',
  `name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '规格名称',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '规格说明',
  `price_cents` int NOT NULL COMMENT '售价（分）',
  `original_price_cents` int NOT NULL DEFAULT '0' COMMENT '划线原价（分），0 表示不显示',
  `min_quantity` int NOT NULL DEFAULT '1' COMMENT '单笔最小购买数量',
  `max_quantity` int NOT NULL DEFAULT '10' COMMENT '单笔最大购买数量',
  `delivery_mode` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'auto' COMMENT '交付方式：auto 自动发货 / manual 人工发货',
  `listed` tinyint(1) NOT NULL DEFAULT '1' COMMENT '是否在前台展示',
  `sort` int NOT NULL DEFAULT '0' COMMENT '排序值，越小越靠前',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  `affiliate_enabled` tinyint(1) NOT NULL DEFAULT '1' COMMENT '是否参与代理销售',
  `affiliate_cost_cents` int NOT NULL DEFAULT '0' COMMENT '代理成本价（分），0 表示使用系统售价',
  PRIMARY KEY (`id`),
  KEY `idx_variants_product` (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品规格';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `products` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `slug` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'URL 唯一标识',
  `name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '商品名称',
  `subtitle` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '商品副标题',
  `badge` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '商品角标文字',
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT '商品描述',
  `image` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '商品图片地址',
  `theme` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'violet' COMMENT '商品卡片主题色',
  `delivery_hint` varchar(160) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '交付方式说明',
  `warnings` json NOT NULL DEFAULT (_utf8mb4'[]') COMMENT '购买前警告，JSON 字符串数组',
  `notes` json NOT NULL DEFAULT (_utf8mb4'[]') COMMENT '购买须知，JSON 对象数组',
  `require_email` tinyint(1) NOT NULL DEFAULT '1' COMMENT '下单是否必须填写收件邮箱',
  `listed` tinyint(1) NOT NULL DEFAULT '1' COMMENT '是否在前台展示',
  `sort` int NOT NULL DEFAULT '0' COMMENT '排序值，越小越靠前',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  `category_id` int NOT NULL COMMENT '所属商品分类 ID',
  `is_expiring` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否为会过期的会员/订阅商品',
  `validity_days` int NOT NULL DEFAULT '0' COMMENT '会员有效期天数，0 表示永久',
  `buyer_input_label` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `buyer_input_placeholder` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `buyer_input_hint` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `buyer_input_length` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_products_slug` (`slug`),
  KEY `idx_products_category` (`category_id`),
  CONSTRAINT `products_category_id_product_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `product_categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品主表';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `settings` (
  `key` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '设置键',
  `value` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '设置值',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='站点键值设置';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE IF NOT EXISTS `withdrawals` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键 ID',
  `affiliate_id` int NOT NULL COMMENT '申请提现的代理 ID',
  `amount_cents` int NOT NULL COMMENT '金额（分）',
  `alipay_account` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '支付宝账号',
  `payee_name` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '支付宝收款人姓名',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' COMMENT '提现状态：pending / paid / rejected / canceled',
  `reject_reason` varchar(300) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '拒绝原因',
  `process_note` varchar(300) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '' COMMENT '处理备注',
  `processed_at` datetime(3) DEFAULT NULL COMMENT '处理时间',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '最后更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_withdraw_affiliate` (`affiliate_id`,`status`),
  KEY `idx_withdraw_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='代理提现申请';
/*!40101 SET character_set_client = @saved_cs_client */;

-- Latest data backfill (self-purchase commissions).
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

SET FOREIGN_KEY_CHECKS=1;
