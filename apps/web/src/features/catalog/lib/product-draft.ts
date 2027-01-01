export type NewProduct = {
  name: string;
  category: string;
  price: number;
  photo: string;
  description: string;
  active: boolean;
};

export const blank: NewProduct = {
  name: '',
  category: 'Cà phê',
  price: 32000,
  photo: '',
  description: '',
  active: true,
};
