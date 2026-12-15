import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import InvoiceEditorPage from '../pages/InvoiceEditorPage';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { items: [] } }),
    post: vi.fn(),
  },
}));

describe('P3 InvoiceEditorPage', () => {
  it('renders 4-column line item table and live A4 preview', () => {
    render(
      <MemoryRouter>
        <InvoiceEditorPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/create invoice/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /preview/i })).toBeInTheDocument();
    expect(screen.getAllByText(/^item$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^quantity$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^rate$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^amount$/i).length).toBeGreaterThan(0);
  });
});
