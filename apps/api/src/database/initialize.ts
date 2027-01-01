import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import type { User, Product, Table } from '#shared/model';
import { dateVN } from '#shared/domain';
import { cfg } from '../config/environment';
import { Db } from './database.service';
import { digest } from '../common/lib/digest';
import { type Sql } from './sql';
import { hashPassword, token } from '../modules/auth/password';
import { starter, ingredients, createRoutines } from './seeds/starter';
import { createOrder, advance, settle } from '../modules/orders/order-workflow';
import { posOrder } from '#shared/contracts/checkout';
import { generateBills } from '../modules/finance/bills.repository';

type Provision = {
  name: string;
  siteId: string;
  placementId: string;
  generation: number;
  jobId: string;
  fence: number;
  invite: string;
  specRev: number;
  plan: string;
  validUntil: string;
};

export async function initialize(db: Db, provision?: Provision) {
  if (!provision) await db.migrate();
  await db.tx(
    async (tx) => {
      if (provision) {
        const busy = await tx.first("SELECT 1 FROM pg_tables WHERE schemaname IN ('public','moc_ops')");
        if (busy) throw Error('EXISTING_VOLUME');
        await db.applyMigrations(tx);
      }
      const shop = await tx.first('SELECT * FROM shop');
      if (shop) return;
      const secret = cfg.test ? process.env.TEST_OWNER_PASSWORD : token(18);
      if (!secret || secret.length < 12) throw Error('Thiếu mật khẩu thử nghiệm đủ dài.');
      const name = cfg.demo ? 'Nguyễn Minh An' : 'Chủ quán';
      const password_hash = await hashPassword(secret);
      await tx.run('INSERT INTO shop(mode) VALUES ($1)', [cfg.mode]);
      const invite = !provision && cfg.mode === 'live' ? token() : undefined;
      const ownerId = await tx.save('staff', undefined, {
        name,
        username: 'admin',
        role: 'owner',
        password_hash,
        must_change: cfg.mode === 'live',
        ...(invite && { invitation: { hash: digest(invite), expires: Date.now() + 86_400_000 } }),
      });
      const owner = await tx.one<User>(
        'SELECT id,name,role,username,must_change FROM staff WHERE id=$1',
        [ownerId],
      );
      await createRoutines(tx);
      await tx.audit(owner, 'Khởi tạo quán', cfg.mode);
      if (cfg.demo) await seedDemo(tx, owner);
      if (provision) {
        await tx.run(`CREATE SCHEMA moc_ops;
          CREATE TABLE moc_ops.binding (
           singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
           placement_id uuid NOT NULL, site_id uuid NOT NULL, generation integer NOT NULL CHECK(generation>0),
           job_id uuid NOT NULL, fence bigint NOT NULL CHECK(fence>0), maintenance boolean NOT NULL DEFAULT true,
           spec_rev bigint NOT NULL, plan text NOT NULL, valid_until timestamptz NOT NULL,
           owner_id uuid NOT NULL REFERENCES public.staff, invite_hash text, invite_until timestamptz NOT NULL,
           activated_at timestamptz, local_domain text
          )`);
        await tx.run(
          `INSERT INTO moc_ops.binding(placement_id,site_id,generation,job_id,fence,spec_rev,plan,valid_until,owner_id,invite_hash,invite_until)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,now()+interval '24 hours')`,
          [
            provision.placementId,
            provision.siteId,
            provision.generation,
            provision.jobId,
            provision.fence,
            provision.specRev,
            provision.plan,
            provision.validUntil,
            owner.id,
            digest(provision.invite),
          ],
        );
        await tx.run('UPDATE shop SET name=$1', [provision.name]);
      } else if (invite) {
        mkdirSync('.local', { recursive: true, mode: 0o700 });
        const dest = cfg.credentials;
        if (existsSync(dest))
          throw Error(
            'Đã có tệp truy cập nhưng database trống. Kiểm tra lại cấu hình hoặc cất tệp cũ trước khi khởi tạo.',
          );
        writeFileSync(
          dest,
          [
            'MỘC CAFÉ · TÀI KHOẢN KHỞI TẠO',
            cfg.publicUrl + '/#invite=' + invite,
            'Mở liên kết trong vòng 24 giờ, xác minh email và tự đặt mật khẩu.',
            'Không gửi tệp này cho người khác.',
          ].join('\n'),
          { mode: 0o600, flag: 'wx' },
        );
        console.log('Liên kết kích hoạt chủ quán trong .local/truy-cap.txt · có hiệu lực 24 giờ.');
      }
    },
    { lock: true, control: !!provision },
  );
}

async function seedDemo(db: Sql, owner: User) {
  await db.run(
    "UPDATE shop SET booking_enabled=true,address='Quận 3, TP. Hồ Chí Minh',phone='0900 000 000'",
  );
  const ids = await starter(db, true);
  const hash = await hashPassword(token());
  for (const [name, username, role, hourly_rate] of [
    ['Lê Bảo Ngọc', 'ngoc', 'cashier', 28000],
    ['Đỗ Hoàng Anh', 'anh', 'barista', 32000],
    ['Phạm Thanh Trúc', 'truc', 'server', 25000],
    ['Võ Minh Châu', 'chau', 'manager', 40000],
  ]) {
    await db.save('staff', undefined, {
      name,
      username,
      role,
      hourly_rate,
      password_hash: hash,
      active: true,
    });
  }
  const names = [
    'Nguyễn Mai Anh',
    'Hà Bảo Trâm',
    'Trần Quang Huy',
    'Lê Việt Khoa',
    'Hoàng Ly',
    'Phan Thu Hiền',
    'Võ Minh Anh',
    'Ngọc Ánh',
    'Thanh Bình',
    'Đức Anh',
    'Đặng Bảo Châu',
    'Trần Hà My',
    'Lê Mạnh Hà',
    'Minh Nguyệt',
    'Duy Khang',
    'Trương Anh Tuấn',
    'Lý Quỳnh',
    'Kim Ngân',
    'Thanh Lâm',
    'Phạm Hải Nam',
  ];
  for (const [i, name] of names.entries())
    await db.save('customers', undefined, { name, phone: '000000' + String(i + 1).padStart(4, '0') });
  await db.run(`INSERT INTO promotions(code,kind,value,min_total,max_discount,starts_on,ends_on,quota) VALUES
 ('CHAOMOC','percent',10,50000,30000,current_date-20,current_date+60,200),
 ('BANMOI','amount',15000,99000,0,current_date-15,current_date+30,100)`);
  await db.run('SELECT setseed(0.421)');
  await db.run(
    `INSERT INTO shifts(opened_by,opened_at,opening_cash,closed_at,closed_by,counted_cash,expected_cash)
 SELECT $1,CASE WHEN d=0 THEN least(now()-interval '1 minute',current_date+time '06:30') ELSE current_date-d+time '06:30' END,1000000,
  CASE WHEN d>0 THEN current_date-d+time '22:30' END,CASE WHEN d>0 THEN $1::uuid END,
  CASE WHEN d>0 THEN 0 END,CASE WHEN d>0 THEN 0 END FROM generate_series(61,0,-1) d`,
    [owner.id],
  );
  // Dữ liệu minh hoạ đi qua cùng sổ đơn, thanh toán, điểm và lô với nghiệp vụ thực.
  await db.run(
    `WITH tickets AS MATERIALIZED (
  SELECT s.id shift_id,s.opened_at + random()*(coalesce(s.closed_at-interval '25 min',now()-interval '15 seconds')-s.opened_at) t,
  CASE WHEN random()<0.36 THEN NULL ELSE 1+floor(random()*12)::int END seat,
  CASE WHEN random()<0.27 THEN 1+floor(random()*20)::int END member,
  (ARRAY[1,1,1,1,1,1,2,2,2,3,3,3,3,4,4,4,5,5,6,7,7,7,7,7,8,9,9,9,9,10,10,11,12,13,14,15,16])[1+floor(random()*37)::int] item,
  (1+(random()<0.47)::int+(random()<0.13)::int) qty, random() pick
  FROM shifts s CROSS JOIN LATERAL generate_series(1,CASE WHEN s.closed_at IS NULL THEN 25 ELSE 38+floor(random()*41)::int+
    CASE WHEN extract(isodow FROM s.opened_at)>=6 THEN 19 ELSE 0 END END) g),
  lines AS (SELECT t.*,p.id product,p.price,p.name,p.photo,ct.id table_id,ct.name label,c.id customer FROM tickets t
  JOIN products p ON p.position=t.item LEFT JOIN cafe_tables ct ON ct.name='Bàn '||lpad(seat::text,2,'0')
  LEFT JOIN customers c ON c.phone='000000'||lpad(t.member::text,4,'0'))
  INSERT INTO orders(reference,shift_id,source,service,table_id,table_name,created_by,customer_id,items,subtotal,total,state,payment,
    created_at,accepted_at,started_at,ready_at,served_at,paid_at)
  SELECT 'MC'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),shift_id,CASE WHEN seat IS NOT NULL AND pick<0.23 THEN 'qr' ELSE 'pos' END,
   CASE WHEN seat IS NOT NULL THEN 'table' WHEN pick<0.22 THEN 'delivery' ELSE 'takeaway' END, table_id,coalesce(label,''),
   CASE WHEN seat IS NOT NULL AND pick<0.23 THEN NULL WHEN pick<0.75 THEN (SELECT id FROM staff WHERE username='ngoc') ELSE $1::uuid END,
   customer,jsonb_build_array(jsonb_build_object('product_id',product,'qty',qty,'name',name,'price',price,'photo',photo,'variant','','note','')),
   price*qty,price*qty,'served','paid',t,t,least(t+interval '1 minute',now()),least(t+interval '3 minutes',now()),least(t+interval '4 minutes',now()),least(t+interval '2 minutes',now())
   FROM lines ORDER BY t`,
    [owner.id],
  );
  await db.run(
    `INSERT INTO payments(order_id,shift_id,actor_id,method,amount,created_at)
  SELECT id,shift_id,coalesce(created_by,$1),CASE WHEN random()<0.39 THEN 'cash' WHEN random()<0.85 THEN 'transfer' ELSE 'card' END,total,paid_at FROM orders`,
    [owner.id],
  );
  await db.run(`UPDATE orders SET points_earned=total/10000 WHERE customer_id IS NOT NULL;
  INSERT INTO point_entries(customer_id,order_id,delta,reason,created_at)
   SELECT customer_id,id,points_earned,'Tích điểm',paid_at FROM orders WHERE customer_id IS NOT NULL;
  UPDATE customers c SET points=(SELECT coalesce(sum(delta),0) FROM point_entries WHERE customer_id=c.id);`);
  await db.run(`CREATE TEMP TABLE demo_needs ON COMMIT DROP AS SELECT o.id order_id,o.created_at,r.ingredient_id,r.quantity*(line->>'qty')::int qty
  FROM orders o CROSS JOIN LATERAL jsonb_array_elements(items) line JOIN recipes r ON r.product_id=(line->>'product_id')::uuid`);
  for (const [i, ingredient_id] of ids.entries()) {
    const [, , , , left, unitCost] = ingredients[i];
    const { id } = await db.one<{ id: string }>(
      `INSERT INTO lots(ingredient_id,received_at,expires_on,initial_qty,qty,initial_cost,cost)
   SELECT $1,current_date-62,current_date+$4::int,coalesce(sum(qty),0)+$2,$2,(coalesce(sum(qty),0)+$2)*$3,$2::numeric*$3
   FROM demo_needs WHERE ingredient_id=$1 RETURNING id`,
      [ingredient_id, left, unitCost, i === 3 || i === 14 ? 2 : 30 + i],
    );
    await db.run(
      `INSERT INTO stock_moves(ingredient_id,lot_id,kind,qty,cost,note,created_at)
    SELECT ingredient_id,id,'opening',initial_qty,initial_cost,'Tồn đầu kỳ mẫu',received_at FROM lots WHERE id=$1`,
      [id],
    );
    await db.run(
      `INSERT INTO stock_moves(ingredient_id,lot_id,order_id,kind,qty,cost,note,created_at)
   SELECT ingredient_id,$2,order_id,'sale',-qty,-qty*$3,'Bán hàng mẫu',created_at FROM demo_needs WHERE ingredient_id=$1 ORDER BY created_at`,
      [ingredient_id, id, unitCost],
    );
  }
  await db.run(
    `UPDATE orders o SET cost=c.cost FROM (SELECT order_id,-sum(cost) cost FROM stock_moves WHERE order_id IS NOT NULL GROUP BY order_id) c WHERE o.id=c.order_id`,
  );
  await db.run(
    `INSERT INTO entries(shift_id,actor_id,kind,category,note,method,amount,created_at)
  SELECT id,$1,'expense',CASE WHEN extract(isodow FROM opened_at)=2 THEN 'Vận chuyển' ELSE 'Vật tư' END,
  'Chi phí vận hành mẫu','cash',50000+10000*floor(random()*15),opened_at+interval '1 min' FROM shifts WHERE closed_at IS NOT NULL`,
    [owner.id],
  );
  await db.run(
    `UPDATE shifts s SET counted_cash=t.cash,expected_cash=t.cash FROM (SELECT id,opening_cash+cash+inflow-outflow cash FROM shift_summary) t WHERE s.id=t.id AND s.closed_at IS NOT NULL`,
  );
  await db.run(`INSERT INTO schedules(staff_id,starts_at,ends_at,note) SELECT id,current_date+d+time '07:00',current_date+d+time '15:00','Ca sáng' FROM staff CROSS JOIN generate_series(-5,5) d WHERE role NOT IN ('owner','manager');
 INSERT INTO attendance(staff_id,hourly_rate,clock_in,clock_out) SELECT staff_id,s.hourly_rate,starts_at,CASE WHEN ends_at<=now() THEN ends_at END FROM schedules a JOIN staff s ON s.id=a.staff_id WHERE starts_at<=now();
 INSERT INTO expense_rules(label,category,amount,due_day) VALUES('Mặt bằng','Thuê mặt bằng',12000000,5),('Internet','Dịch vụ',280000,28);`);
  await generateBills(db);
  const products = await db.all<Product>('SELECT * FROM products ORDER BY position');
  const tables = await db.all<Table>('SELECT * FROM cafe_tables WHERE active ORDER BY name');
  for (let i = 0; i < 6; i++) {
    const item = products[[0, 6, 2, 8, 3, 1][i]];
    const result = await createOrder(
      db,
      i === 5 ? null : owner,
      posOrder.parse({
        items: [{ product_id: item.id, qty: 1, note: i === 0 ? 'Ít đá, ít ngọt' : '' }],
        expected_total: item.price,
        service: i === 3 ? 'takeaway' : 'table',
        table_id: i === 3 ? null : tables[i].id,
        guest: i === 3 ? 'Bạn Hạnh' : '',
      }),
      i === 5 ? tables[i].token : undefined,
    );
    if ([0, 1, 2].includes(i)) await advance(db, owner, result.id, 'making');
    if (i === 0) await advance(db, owner, result.id, 'ready');
    if ([1, 3].includes(i))
      await settle(db, owner, [result.id], [{ method: 'cash', amount: item.price }]);
  }
  await db.run(
    "INSERT INTO reservations(table_id,name,phone,guests,starts_at,ends_at,created_by) VALUES ($1,'Ngọc Mai','0000000012',2,now()+interval '2 hours',now()+interval '3 hours',$2)",
    [tables[10].id, owner.id],
  );
  await db.audit(owner, 'Nạp quán mẫu', dateVN());
}
