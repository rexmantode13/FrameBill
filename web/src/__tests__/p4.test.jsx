import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import InvoiceHistoryPage from '../pages/InvoiceHistoryPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { items: [] } }),
    post: vi.fn(),
  },
}));

describe('P4 InvoiceHistoryPage', () => {
  it('renders invoice history table', () => {
    render(
      <MemoryRouter>
        <InvoiceHistoryPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/^invoices$/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/search by invoice/i)).toBeInTheDocument();
  });
});
