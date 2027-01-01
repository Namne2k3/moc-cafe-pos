import { Button } from '@/shared/ui/Button';
import { Empty } from '@/shared/ui/Feedback';
import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <Empty title="Không thể hiển thị màn hình này" sub="Tải lại để lấy dữ liệu mới nhất.">
        <Button onClick={() => location.reload()}>Tải lại</Button>
      </Empty>
    ) : (
      this.props.children
    );
  }
}
