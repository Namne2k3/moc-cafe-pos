CREATE TABLE toppings (
 product_id uuid NOT NULL REFERENCES products,
 name text NOT NULL,
 position int NOT NULL,
 extra integer NOT NULL CHECK (extra>=0),
 ingredient_id uuid NOT NULL REFERENCES ingredients,
 quantity numeric(15,3) NOT NULL CHECK(quantity>0),
 PRIMARY KEY(product_id,name)
);
CREATE INDEX ON toppings(ingredient_id);

CREATE VIEW priced_menu AS
SELECT p.*,coalesce(x.toppings,'[]'::jsonb) toppings
FROM menu_products p
LEFT JOIN (
 SELECT a.product_id,jsonb_agg(jsonb_build_object(
   'name',a.name,'extra',a.extra,'ingredient_id',a.ingredient_id,'quantity',a.quantity,
   'available',i.active AND i.available>=a.quantity+coalesce(r.quantity,0)
 ) ORDER BY a.position) toppings
 FROM toppings a JOIN stock_summary i ON i.id=a.ingredient_id
 LEFT JOIN recipes r ON r.product_id=a.product_id AND r.ingredient_id=a.ingredient_id
 GROUP BY a.product_id
) x ON x.product_id=p.id;

-- Supply examples only to previously installed demo stores.
INSERT INTO toppings(product_id,name,position,extra,ingredient_id,quantity)
SELECT p.id,'Thêm cà phê',1,10000,i.id,10
 FROM products p CROSS JOIN ingredients i CROSS JOIN shop s
 WHERE s.mode='demo' AND p.category='Cà phê' AND i.name='Cà phê hạt';
