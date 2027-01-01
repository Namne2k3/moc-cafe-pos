import { type Sql } from '../sql';

export const ingredients: [string, string, number, number, number, number][] = [
  // Tên, đơn vị, tối thiểu, mục tiêu, tồn cuối kỳ mẫu, giá vốn mẫu trên đơn vị
  ['Cà phê hạt', 'g', 1500, 6000, 4320, 280],
  ['Sữa đặc', 'ml', 1200, 5000, 880, 48],
  ['Sữa tươi', 'ml', 3000, 12000, 7840, 34],
  ['Kem béo', 'ml', 1000, 4000, 1820, 85],
  ['Bột matcha', 'g', 150, 800, 115, 950],
  ['Bột cacao', 'g', 200, 1000, 485, 390],
  ['Trà đen', 'g', 250, 1500, 940, 220],
  ['Đào ngâm', 'g', 500, 3500, 2650, 83],
  ['Sả cây', 'g', 100, 600, 420, 39],
  ['Tắc tươi', 'g', 500, 2500, 1860, 32],
  ['Trà hibiscus', 'g', 100, 800, 680, 350],
  ['Vải ngâm', 'g', 500, 2500, 1605, 85],
  ['Xoài', 'g', 1000, 5000, 2670, 48],
  ['Nước đường', 'ml', 1000, 5000, 3940, 16],
  ['Bánh sừng bò', 'cái', 8, 40, 24, 14500],
  ['Bánh phô mai', 'miếng', 6, 24, 14, 18000],
  ['Tiramisu', 'miếng', 6, 24, 16, 19500],
  ['Bánh tart trứng', 'cái', 6, 30, 5, 11500],
];

const products: [string, string, number, string, Record<number, number>][] = [
  ['Cà phê sữa đá', 'Cà phê', 32000, 'Cà phê phin đậm vị, sữa đặc và đá viên.', { 0: 20, 1: 30 }],
  ['Cà phê đen đá', 'Cà phê', 28000, 'Cà phê rang mộc, hậu vị đắng dịu.', { 0: 22, 13: 10 }],
  ['Bạc xỉu', 'Cà phê', 35000, 'Nhiều sữa tươi, một chút cà phê phin.', { 0: 12, 1: 25, 2: 110 }],
  ['Cà phê muối', 'Cà phê', 39000, 'Phin nâu cùng lớp kem muối mịn.', { 0: 20, 1: 20, 3: 35 }],
  ['Latte nóng', 'Cà phê', 45000, 'Espresso và sữa tươi đánh nóng.', { 0: 18, 2: 180 }],
  ['Espresso', 'Cà phê', 30000, 'Một shot espresso nguyên bản.', { 0: 18 }],
  [
    'Matcha latte',
    'Matcha & cacao',
    49000,
    'Matcha thanh nhẹ hòa cùng sữa tươi.',
    { 4: 5, 2: 160, 13: 15 },
  ],
  [
    'Cacao sữa đá',
    'Matcha & cacao',
    42000,
    'Cacao nguyên chất, sữa tươi và sữa đặc.',
    { 5: 18, 2: 120, 1: 25 },
  ],
  [
    'Trà đào cam sả',
    'Trà trái cây',
    45000,
    'Trà đen ủ thơm, đào miếng và hương sả.',
    { 6: 6, 7: 60, 8: 10, 13: 20 },
  ],
  ['Trà tắc', 'Trà trái cây', 32000, 'Trà đen, tắc tươi chua ngọt.', { 6: 6, 9: 35, 13: 25 }],
  ['Trà vải hibiscus', 'Trà trái cây', 45000, 'Trà hoa đỏ và vải mọng.', { 10: 6, 11: 55, 13: 20 }],
  ['Sinh tố xoài', 'Sinh tố', 49000, 'Xoài chín xay mịn cùng sữa.', { 12: 150, 2: 70, 1: 20 }],
  ['Croissant bơ', 'Bánh ngọt', 35000, 'Bánh sừng bò giòn thơm bơ.', { 14: 1 }],
  ['Bánh phô mai', 'Bánh ngọt', 42000, 'Phô mai nướng, đế bánh quy.', { 15: 1 }],
  ['Tiramisu', 'Bánh ngọt', 45000, 'Kem mascarpone, cà phê và cacao.', { 16: 1 }],
  ['Tart trứng', 'Bánh ngọt', 25000, 'Vỏ ngàn lớp, kem trứng mềm.', { 17: 1 }],
];

export async function starter(db: Sql, demo = false) {
  const ids: string[] = [];
  const suppliers: string[] = [];
  if (demo)
    for (const name of ['Nông trại Cao Nguyên', 'Sữa & Bơ An Nhiên', 'Bếp bánh Nhà Mình']) {
      suppliers.push(await db.save('suppliers', undefined, { name }));
    }
  for (const [i, [name, unit, minimum, target]] of ingredients.entries()) {
    ids.push(
      await db.save('ingredients', undefined, {
        name,
        unit,
        minimum,
        target,
        supplier_id: demo ? suppliers[i >= 14 ? 2 : [1, 2, 3].includes(i) ? 1 : 0] : null,
      }),
    );
  }
  for (const [i, [name, category, price, description, recipe]] of products.entries()) {
    const variants = i < 12 && i !== 5 ? [{ name: 'L', extra: 8000, factor: 130 }] : [];
    const pk = await db.save('products', undefined, {
      name,
      category,
      price,
      photo: '/photos/' + (i + 1) + '.webp',
      description,
      variants: JSON.stringify(variants),
    });
    const add = (label: string, extra: number, key: number, qty: number) =>
      db.run(
        'INSERT INTO toppings(product_id,name,position,extra,ingredient_id,quantity) VALUES ($1,$2,1,$3,$4,$5)',
        [pk, label, extra, ids[key], qty],
      );
    if (i < 6) await add('Thêm cà phê', 10000, 0, 10);
    if (i === 6 || i === 7) await add('Thêm kem béo', 8000, 3, 25);
    if (i === 8) await add('Thêm đào', 7000, 7, 40);
    if (i === 10) await add('Thêm vải', 7000, 11, 40);
    for (const [key, quantity] of Object.entries(recipe))
      await db.run('INSERT INTO recipes VALUES($1,$2,$3)', [pk, ids[+key], quantity]);
  }
  for (let i = 1; i <= 12; i++)
    await db.save('cafe_tables', undefined, {
      name: 'Bàn ' + String(i).padStart(2, '0'),
      area: i <= 6 ? 'Trong nhà' : i <= 9 ? 'Sân vườn' : 'Tầng 2',
      seats: i % 3 === 1 ? 2 : 4,
    });
  return ids;
}

export async function createRoutines(db: Sql) {
  await db.run(`INSERT INTO routines(name,period) VALUES
 ('Kiểm tra két và tiền lẻ','open'),('Kiểm tra hạn sữa, trà và bánh','open'),('Vệ sinh máy pha, thử espresso','open'),
 ('Bổ sung đá, ly và nguyên liệu','mid'),('Đối soát chuyển khoản','close'),('Ghi hao hụt, vệ sinh máy và quầy','close'),('Tắt thiết bị, kiểm tra cửa','close')`);
}
