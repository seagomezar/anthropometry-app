import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { RecordContextProvider } from 'react-admin';
import { TimeField } from './TimeField';

describe('TimeField component', () => {
  test('renders the formatted time correctly', () => {
    const testDate = new Date(2023, 3, 18, 12, 30); // April 18, 2023 12:30 PM
    const record = { testTime: testDate };

    render(
      <RecordContextProvider value={record}>
        <TimeField source="testTime" />
      </RecordContextProvider>
    );

    const timeElement = screen.getByLabelText('12:30 PM');
    expect(timeElement).toBeInTheDocument();
    expect(timeElement.tagName).toBe('TIME');
    expect(timeElement).toHaveAttribute('dateTime', testDate.toISOString());
    expect(timeElement).toHaveTextContent('12:30 PM');
  });

  test('renders the placeholder when no record is present', () => {
    render(
      <RecordContextProvider value={null}>
        <TimeField source="testTime" />
      </RecordContextProvider>
    );

    const placeholderElement = screen.getByLabelText('No time available');
    expect(placeholderElement).toBeInTheDocument();
    expect(placeholderElement).toHaveClass('placeholder');
    expect(placeholderElement).toHaveTextContent('—');
  });

  test('renders dash placeholder instead of "0" when value is falsy (0, empty string, null)', () => {
    render(
      <RecordContextProvider value={{ testTime: 0 }}>
        <TimeField source="testTime" />
      </RecordContextProvider>
    );

    const placeholderElement = screen.getByLabelText('No time available');
    expect(placeholderElement).toBeInTheDocument();
    expect(placeholderElement).not.toHaveTextContent('0');
    expect(placeholderElement).toHaveTextContent('—');
  });

  test('guards invalid/unparseable date strings without throwing RangeError', () => {
    expect(() =>
      render(
        <RecordContextProvider value={{ testTime: 'malformed-date-value' }}>
          <TimeField source="testTime" />
        </RecordContextProvider>
      )
    ).not.toThrow();

    const placeholderElement = screen.getByLabelText('No time available');
    expect(placeholderElement).toBeInTheDocument();
    expect(placeholderElement).toHaveTextContent('—');
  });

  test('formats ISO timestamps deterministically across IANA timeZone options via Intl.DateTimeFormat and supports wall-clock HH:MM strings', () => {
    const { unmount } = render(
      <RecordContextProvider value={{ testTime: '2025-03-19T14:05:00.000Z' }}>
        <TimeField
          source="testTime"
          locales="en-GB"
          options={{ hour: '2-digit', minute: '2-digit', timeZone: 'UTC', hour12: false }}
        />
      </RecordContextProvider>
    );

    const utcElement = screen.getByLabelText('14:05');
    expect(utcElement.tagName).toBe('TIME');
    expect(utcElement).toHaveAttribute('dateTime', '2025-03-19T14:05:00.000Z');
    unmount();

    render(
      <RecordContextProvider value={{ testTime: '09:30' }}>
        <TimeField source="testTime" locales="en-US" />
      </RecordContextProvider>
    );
    const wallElement = screen.getByLabelText('09:30 AM');
    expect(wallElement.tagName).toBe('TIME');
    expect(wallElement).toHaveAttribute('dateTime', '09:30');
  });
});
