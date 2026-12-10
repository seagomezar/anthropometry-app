import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AdminContext, defaultI18nProvider, ResourceContextProvider } from 'react-admin';
import { describe, it, expect } from 'vitest';
import { Empty } from './Empty';

describe('Empty', () => {
  it('generates unique per-instance aria-labelledby heading IDs without duplicate static IDs', () => {
    render(
      <AdminContext i18nProvider={defaultI18nProvider}>
        <ResourceContextProvider value="user">
          <Empty />
          <Empty />
        </ResourceContextProvider>
      </AdminContext>
    );

    const regions = screen.getAllByRole('region');
    expect(regions).toHaveLength(2);

    const firstLabelId = regions[0].getAttribute('aria-labelledby');
    const secondLabelId = regions[1].getAttribute('aria-labelledby');
    expect(firstLabelId).toBeTruthy();
    expect(secondLabelId).toBeTruthy();
    expect(firstLabelId).not.toBe(secondLabelId);
  });
});
