-- Một cơ sở, một ngăn kéo. VND nguyên, định lượng theo đơn vị cơ sở.
CREATE TABLE shop (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  mode text NOT NULL CHECK(mode IN ('live','demo','test')),
  name text NOT NULL DEFAULT 'Mộc Café',
  address text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  tax_code text NOT NULL DEFAULT '',
  footer text NOT NULL DEFAULT 'Cảm ơn bạn, hẹn gặp lại!',
  earn_every integer NOT NULL DEFAULT 10000 CHECK (earn_every >= 1000),
  point_value integer NOT NULL DEFAULT 500 CHECK (point_value >= 0),
  qr_mode text NOT NULL DEFAULT 'review' CHECK(qr_mode IN ('off','review','auto')),
  bank_bin text NOT NULL DEFAULT '',
  bank_account text NOT NULL DEFAULT '',
  bank_owner text NOT NULL DEFAULT '',
  low_days integer NOT NULL DEFAULT 3 CHECK(low_days BETWEEN 1 AND 30),
  print_kitchen boolean NOT NULL DEFAULT false,
  print_receipt boolean NOT NULL DEFAULT false,
  invoice_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner','manager','cashier','barista','server')),
  hourly_rate integer NOT NULL DEFAULT 0 CHECK(hourly_rate >= 0),
  active boolean NOT NULL DEFAULT true,
  must_change boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE sessions (
  digest text PRIMARY KEY,
  staff_id uuid NOT NULL REFERENCES staff,
  expires_at timestamptz NOT NULL
);
CREATE INDEX ON sessions(staff_id);
CREATE INDEX ON sessions(expires_at);
CREATE TABLE audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES staff,
  actor_name text NOT NULL,
  action text NOT NULL,
  entity text NOT NULL DEFAULT '',
  detail jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON audit(created_at DESC);
CREATE TABLE commands (
  actor text NOT NULL,
  key uuid NOT NULL,
  fingerprint text NOT NULL,
  result jsonb,
  created_at timestamptz DEFAULT now() NOT NULL,
  PRIMARY KEY(actor,key)
);
CREATE INDEX ON commands(created_at);

CREATE TABLE cafe_tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  area text NOT NULL,
  seats integer NOT NULL CHECK(seats > 0),
  token uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id uuid NOT NULL REFERENCES cafe_tables,
  name text NOT NULL,
  phone text NOT NULL,
  guests integer NOT NULL CHECK (guests > 0),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  note text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT 'booked' CHECK(state IN ('booked','arrived','cancelled','done','missed')),
  created_by uuid REFERENCES staff,
  CHECK(ends_at>starts_at)
);
CREATE INDEX ON reservations(table_id,starts_at);

CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL UNIQUE,
  birthday date,
  note text NOT NULL DEFAULT '',
  points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  kind text NOT NULL CHECK(kind IN ('amount','percent')),
  value integer NOT NULL CHECK(value > 0 AND (kind<>'percent' OR value<=100)),
  min_total integer NOT NULL DEFAULT 0 CHECK(min_total>=0),
  max_discount integer NOT NULL DEFAULT 0 CHECK(max_discount>=0),
  starts_on date NOT NULL,
  ends_on date NOT NULL CHECK(ends_on>=starts_on),
  quota integer NOT NULL DEFAULT 0 CHECK(quota>=0),
  uses integer NOT NULL DEFAULT 0 CHECK(uses>=0),
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opened_by uuid NOT NULL REFERENCES staff,
  opened_at timestamptz NOT NULL DEFAULT now(),
  opening_cash bigint NOT NULL CHECK(opening_cash>=0),
  closed_by uuid REFERENCES staff,
  closed_at timestamptz,
  expected_cash bigint,
  counted_cash bigint CHECK(counted_cash>=0),
  note text NOT NULL DEFAULT '',
  CHECK ((closed_at IS NULL) = (counted_cash IS NULL))
);
CREATE UNIQUE INDEX single_drawer ON shifts((true)) WHERE closed_at IS NULL;
CREATE INDEX ON shifts(opened_at DESC);

CREATE TABLE suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  phone text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  unit text NOT NULL,
  minimum numeric(15,3) NOT NULL CHECK(minimum>=0),
  target numeric(15,3) NOT NULL CHECK(target>=minimum),
  supplier_id uuid REFERENCES suppliers,
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data bytea NOT NULL
);
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  price integer NOT NULL CHECK(price>0),
  photo text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  variants jsonb NOT NULL DEFAULT '[]',
  active boolean NOT NULL DEFAULT true,
  position int GENERATED BY DEFAULT AS IDENTITY,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE recipes (
  product_id uuid NOT NULL REFERENCES products,
  ingredient_id uuid NOT NULL REFERENCES ingredients,
  quantity numeric(15,3) NOT NULL CHECK(quantity>0),
  PRIMARY KEY(product_id,ingredient_id)
);
CREATE INDEX ON recipes(ingredient_id);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number bigint GENERATED ALWAYS AS IDENTITY (START WITH 1001) UNIQUE,
  reference text NOT NULL UNIQUE,
  tracking uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  shift_id uuid NOT NULL REFERENCES shifts,
  source text NOT NULL CHECK(source IN ('pos','qr')),
  service text NOT NULL CHECK(service IN ('table','takeaway','delivery')),
  table_id uuid REFERENCES cafe_tables,
  table_name text NOT NULL DEFAULT '',
  created_by uuid REFERENCES staff,
  customer_id uuid REFERENCES customers,
  guest text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  items jsonb NOT NULL CHECK(jsonb_array_length(items)>0),
  needs jsonb NOT NULL DEFAULT '[]',
  subtotal integer NOT NULL CHECK(subtotal>0),
  promo_id uuid REFERENCES promotions,
  promo_code text NOT NULL DEFAULT '',
  discount integer NOT NULL DEFAULT 0 CHECK(discount>=0),
  points_used integer NOT NULL DEFAULT 0 CHECK(points_used>=0),
  points_earned integer NOT NULL DEFAULT 0 CHECK(points_earned>=0),
  total integer NOT NULL CHECK(total>=0),
  cost bigint NOT NULL DEFAULT 0 CHECK(cost>=0),
  state text NOT NULL CHECK(state IN ('pending','queued','making','ready','served','cancelled')),
  payment text NOT NULL DEFAULT 'unpaid' CHECK(payment IN ('unpaid','paid','refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  started_at timestamptz,
  ready_at timestamptz,
  served_at timestamptz,
  paid_at timestamptz,
  refunded_at timestamptz,
  cancelled_at timestamptz,
  reason text NOT NULL DEFAULT '',
  stock_returned boolean NOT NULL DEFAULT false,
  buyer jsonb,
  CHECK(total=subtotal-discount),
  CHECK((table_id IS NOT NULL)=(service='table')),
  CHECK((paid_at IS NULL)=(payment='unpaid')),
  CHECK((refunded_at IS NOT NULL)=(payment='refunded'))
);
CREATE INDEX ON orders(created_at DESC);
CREATE INDEX ON orders(paid_at DESC) WHERE paid_at IS NOT NULL;
CREATE INDEX ON orders(refunded_at) WHERE refunded_at IS NOT NULL;
CREATE INDEX ON orders(customer_id,created_at DESC);
CREATE INDEX ON orders(shift_id);
CREATE INDEX ON orders(table_id) WHERE state<>'cancelled';
CREATE INDEX ON orders(state,created_at) WHERE state NOT IN ('served','cancelled');
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders,
  shift_id uuid NOT NULL REFERENCES shifts,
  actor_id uuid REFERENCES staff,
  method text NOT NULL CHECK(method IN ('cash','transfer','card')),
  amount bigint NOT NULL,
  tendered bigint,
  external_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON payments(order_id);
CREATE INDEX ON payments(shift_id);
CREATE INDEX ON payments(created_at DESC);
CREATE TABLE bank_events (
  external_id text PRIMARY KEY,
  amount bigint NOT NULL,
  reference text,
  order_id uuid REFERENCES orders,
  state text NOT NULL CHECK(state IN ('matched','unmatched','resolved')),
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE point_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers,
  order_id uuid REFERENCES orders,
  delta integer NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON point_entries(customer_id,created_at DESC);

CREATE TABLE purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  supplier_id uuid REFERENCES suppliers,
  state text NOT NULL CHECK(state IN ('draft','received','cancelled')),
  lines jsonb NOT NULL CHECK(jsonb_array_length(lines)>0),
  total bigint NOT NULL CHECK(total>=0),
  due_on date,
  note text NOT NULL DEFAULT '',
  created_by uuid NOT NULL REFERENCES staff,
  created_at timestamptz NOT NULL DEFAULT now(),
  received_at timestamptz,
  paid_at timestamptz
);
CREATE INDEX ON purchases(created_at DESC);
CREATE TABLE lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ingredient_id uuid NOT NULL REFERENCES ingredients,
  purchase_id uuid REFERENCES purchases,
  received_at timestamptz NOT NULL DEFAULT now(),
  expires_on date,
  initial_qty numeric(15,3) NOT NULL CHECK(initial_qty>0),
  qty numeric(15,3) NOT NULL CHECK(qty>=0),
  initial_cost bigint NOT NULL CHECK(initial_cost>=0),
  cost bigint NOT NULL CHECK(cost>=0),
  CHECK (qty<=initial_qty AND cost<=initial_cost)
);
CREATE INDEX ON lots(ingredient_id,expires_on,received_at) WHERE qty>0;
CREATE TABLE stock_moves (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ingredient_id uuid NOT NULL REFERENCES ingredients,
  lot_id uuid NOT NULL REFERENCES lots,
  order_id uuid REFERENCES orders,
  actor_id uuid REFERENCES staff,
  kind text NOT NULL CHECK(kind IN ('purchase','count','sale','return','waste','opening')),
  qty numeric(15,3) NOT NULL CHECK(qty<>0),
  cost bigint NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON stock_moves(ingredient_id,created_at DESC);
CREATE INDEX ON stock_moves(order_id) WHERE order_id IS NOT NULL;
CREATE INDEX ON stock_moves(created_at DESC);

CREATE TABLE expense_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  category text NOT NULL,
  amount bigint NOT NULL CHECK(amount>0),
  due_day int NOT NULL CHECK(due_day BETWEEN 1 AND 31),
  starts_on date NOT NULL DEFAULT current_date,
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id uuid NOT NULL REFERENCES expense_rules,
  label text NOT NULL,
  category text NOT NULL,
  amount bigint NOT NULL CHECK(amount>0),
  due_on date NOT NULL,
  paid_at timestamptz,
  UNIQUE(rule_id,due_on)
);
CREATE TABLE entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id uuid REFERENCES shifts,
  actor_id uuid NOT NULL REFERENCES staff,
  kind text NOT NULL CHECK(kind IN ('expense','income','deposit','withdraw','purchase')),
  category text NOT NULL,
  note text NOT NULL,
  method text NOT NULL CHECK(method IN ('cash','transfer','card')),
  amount bigint NOT NULL CHECK(amount>0),
  purchase_id uuid UNIQUE REFERENCES purchases,
  bill_id uuid UNIQUE REFERENCES bills,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK((kind='purchase')=(purchase_id IS NOT NULL)),
  CHECK(method<>'cash' OR shift_id IS NOT NULL)
);
CREATE INDEX ON entries(shift_id);
CREATE INDEX ON entries(created_at DESC);

CREATE TABLE schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL CHECK(ends_at>starts_at),
  note text NOT NULL DEFAULT '',
  cancelled boolean NOT NULL DEFAULT false
);
CREATE INDEX ON schedules(staff_id,starts_at);
CREATE TABLE attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff,
  hourly_rate integer NOT NULL CHECK(hourly_rate>=0),
  clock_in timestamptz NOT NULL DEFAULT now(),
  clock_out timestamptz CHECK(clock_out>=clock_in),
  note text NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX clocked_in ON attendance(staff_id) WHERE clock_out IS NULL;
CREATE INDEX ON attendance(clock_in);
CREATE TABLE routines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  period text NOT NULL CHECK(period IN ('open','mid','close')),
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE routine_checks (
  routine_id uuid NOT NULL REFERENCES routines,
  shift_id uuid NOT NULL REFERENCES shifts,
  actor_id uuid NOT NULL REFERENCES staff,
  checked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (routine_id,shift_id)
);

CREATE TABLE jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK(kind IN ('invoice','credit','kitchen','receipt')),
  order_id uuid NOT NULL REFERENCES orders,
  payload jsonb NOT NULL,
  state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','done','failed','held')),
  attempts integer NOT NULL DEFAULT 0,
  next_at timestamptz NOT NULL DEFAULT now(),
  error text NOT NULL DEFAULT '',
  remote_id text,
  lookup_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (kind,order_id)
);
CREATE INDEX ON jobs(state,next_at);
CREATE TABLE maintenance (
  name text PRIMARY KEY,
  last_success timestamptz,
  last_error text,
  last_attempt timestamptz
);
