import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BusinessProfilePage from '../pages/BusinessProfilePage';
import ClientsPage from '../pages/ClientsPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { items: [] } }),
    put: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('P2 pages', () => {
  it('renders BusinessProfilePage', () => {
    render(<BusinessProfilePage />);
    expect(screen.getByText(/business profile/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/business name/i)).toBeInTheDocument();
  });

  it('renders ClientsPage', () => {
    render(<ClientsPage />);
    expect(screen.getByText(/^clients$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add client/i })).toBeInTheDocument();
  });
});
