import { CartDrawer } from '@/features/cart/components/CartDrawer';
import { CartLines } from '@/features/cart/components/CartLines';
import { useCart } from '@/features/cart/hooks/useCart';
import { useCatalog } from '@/features/catalog/hooks/useCatalogQueries';
import { OrderModal } from '@/features/orders/components/OrderModal';
import { useActiveOrders } from '@/features/orders/hooks/useOrdersQueries';
import { money } from '@/shared/lib/format';
import { useCafe } from '@/shared/session/cafe-context';
import { Button, IconButton } from '@/shared/ui/Button';
import { Banner, Loading } from '@/shared/ui/Feedback';
import { NumberField, Select } from '@/shared/ui/Fields';
import { SummaryRow } from '@/shared/ui/Layout';
import { Confirm, Modal } from '@/shared/ui/Modal';
import { Chip } from '@/shared/ui/Status';
import { ChevronRight, NotebookPen, Tag, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRegister } from '../hooks/useRegister';
import { MemberSelect } from './MemberSelect';
import { OrderNote } from './OrderNote';
import { ProductPicker } from './ProductPicker';
import { ServicePicker } from './ServicePicker';
import { SubmitOrder } from './SubmitOrder';

export function Register({ table, scope }: { table: string | null; scope: string }) {
  const c = useCafe(),
    navigate = useNavigate();
  const { data, error } = useCatalog();
  const { data: tickets } = useActiveOrders();
  const products = data?.products || [];
  const cart = useCart(scope, products, table);
  const { draft, qty, subtotal, update } = cart;
  const [modal, setModal] = useState<'member' | 'clear' | 'promo' | 'note' | null>(null);
  const [note, setNote] = useState(''),
    [guest, setGuest] = useState('');
  const close = () => setModal(null);
  const {
    eligible,
    offer,
    maxPoints,
    used,
    reduction,
    total,
    member,
    selectMember,
    promo,
    setPromo,
    setPoints,
    ticket,
    clearTicket,
    busy,
    cannotSend,
    create,
    reset,
  } = useRegister(cart, close);
  const tableOrders = tickets?.orders.filter((o) => o.table_id === draft.table_id) || [];
  if (!data) return <Loading error={error} />;
  return (
    <div className="pos-layout">
      <ProductPicker products={products} cart={cart} />
      <CartDrawer title="Xem đơn" qty={qty} total={total}>
        <div className="cart-box">
          <div className="cart-header">
            <div className="row-flex">
              <h2>
                Đơn hiện tại <Chip tone="green">{qty}</Chip>
              </h2>
              <IconButton
                label="Xóa đơn nháp"
                icon={Trash2}
                size="sm"
                disabled={!qty}
                onClick={() => setModal('clear')}
              />
            </div>
            <ServicePicker
              draft={draft}
              update={update}
              data={data}
              tickets={tickets}
              tableOrders={tableOrders}
            />
            {c.till && (
              <button className="member-add" onClick={() => setModal('member')}>
                <UserRound size={17} />
                <span>{member ? member.name + ' · ' + member.points + ' điểm' : 'Thêm khách hàng'}</span>
                <ChevronRight size={15} />
              </button>
            )}
          </div>
          <CartLines cart={cart} products={products} />
          <div className="cart-bottom">
            {cart.invalid && <Banner tone="red">Có món vừa hết. Vui lòng kiểm tra lại.</Banner>}
            {(draft.guest || draft.note) && (
              <button className="draft-note" onClick={() => setModal('note')}>
                {[draft.guest, draft.note].filter(Boolean).join(' · ')}
              </button>
            )}
            <div className="chip-row">
              <Button
                size="sm"
                icon={NotebookPen}
                onClick={() => {
                  setNote(draft.note);
                  setGuest(draft.guest);
                  setModal('note');
                }}
              >
                {draft.service === 'delivery' ? 'Thông tin giao hàng' : 'Ghi chú'}
              </Button>
              {c.till && (
                <Button
                  size="sm"
                  variant={reduction ? 'tinted' : 'plain'}
                  icon={Tag}
                  disabled={!qty}
                  onClick={() => setModal('promo')}
                >
                  {offer?.code || 'Ưu đãi & điểm'}
                </Button>
              )}
            </div>
            <SummaryRow label={'Tạm tính (' + qty + ' món)'}>{money(subtotal)}</SummaryRow>
            {!!reduction && (
              <SummaryRow label="Giảm giá & điểm">
                <span className="green-text">−{money(reduction)}</span>
              </SummaryRow>
            )}
            <SummaryRow label="Tổng cộng" strong>
              {money(total)}
            </SummaryRow>
            <SubmitOrder cannotSend={cannotSend} create={create} busy={busy} />
          </div>
        </div>
      </CartDrawer>
      {modal === 'member' && <MemberSelect onClose={close} onSelect={selectMember} />}
      {modal === 'clear' && (
        <Confirm title="Xóa đơn nháp?" onClose={close} danger action="Xóa đơn nháp" accept={reset}>
          Đơn này chưa gửi đến quầy. Toàn bộ món đã chọn sẽ được bỏ.
        </Confirm>
      )}
      {modal === 'note' && (
        <OrderNote
          draft={draft}
          close={close}
          update={update}
          note={note}
          guest={guest}
          setGuest={setGuest}
          setNote={setNote}
        />
      )}
      {modal === 'promo' && (
        <Modal
          title="Ưu đãi & điểm"
          onClose={close}
          size="sm"
          footer={
            <Button variant="green" wide onClick={close}>
              Áp dụng · Giảm {money(reduction)}
            </Button>
          }
        >
          <div className="stack">
            <Select label="Mã khuyến mãi" value={promo} onValue={setPromo}>
              <option value="">Không dùng mã</option>
              {eligible.map((p) => (
                <option key={p.id} value={p.code} disabled={subtotal < p.min_total}>
                  {p.code} · Giảm {p.kind === 'amount' ? money(p.value) : p.value + '%'}{' '}
                  {p.min_total ? 'từ ' + money(p.min_total) : ''}
                </option>
              ))}
            </Select>
            {member && c.shop.point_value ? (
              <>
                <NumberField
                  label={'Đổi điểm của ' + member.name}
                  min={0}
                  max={maxPoints}
                  value={used}
                  onValue={(v) => setPoints(Math.max(0, Math.min(maxPoints, v)))}
                  hint={'Tối đa ' + maxPoints + ' điểm · ' + money(c.shop.point_value) + '/điểm'}
                />
                <Button variant="tinted" onClick={() => setPoints(maxPoints)}>
                  Dùng tối đa
                </Button>
              </>
            ) : (
              <p className="sub">
                {member ? 'Quán đã tắt đổi điểm.' : 'Chọn thành viên để dùng điểm tích lũy.'}
              </p>
            )}
            <Button
              variant="ghost"
              onClick={() => {
                setPromo('');
                setPoints(0);
              }}
            >
              Bỏ toàn bộ ưu đãi
            </Button>
          </div>
        </Modal>
      )}
      {ticket && (
        <OrderModal
          orderId={ticket.id}
          pay={ticket.pay}
          onClose={() => {
            clearTicket();
            if (table) navigate('/ban');
          }}
        />
      )}
    </div>
  );
}
