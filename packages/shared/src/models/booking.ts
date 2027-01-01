export const reservationStates = {
  booked: 'Đã đặt',
  arrived: 'Đã đến',
  cancelled: 'Đã hủy',
  done: 'Hoàn tất',
  missed: 'Không đến',
};

export interface BookingSlots {
  name: string;
  phone: string;
  address: string;
  enabled: boolean;
  duration: number;
  slots: string[];
  demo: boolean;
}

export interface GuestReservation {
  name: string;
  phone: string;
  address: string;
  guests: number;
  starts_at: string;
  ends_at: string;
  state: Reservation['state'];
  cancellable: boolean;
}

export interface Reservation {
  online: boolean;
  id: string;
  table_id: string;
  name: string;
  phone: string;
  guests: number;
  starts_at: string;
  ends_at: string;
  note: string;
  state: keyof typeof reservationStates;
  table_name: string;
}
