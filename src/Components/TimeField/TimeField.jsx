import React from 'react';
import { useRecordContext } from 'react-admin';
import PropTypes from 'prop-types';
import './TimeField.css';

const WALL_CLOCK_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

const formatWithIntl = (dateObj, locales, options) => {
  try {
    return new Intl.DateTimeFormat(locales, options).format(dateObj);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(dateObj);
  }
};

export const TimeField = ({
  source,
  locales = 'en-US',
  options = { hour: '2-digit', minute: '2-digit' },
}) => {
  const record = useRecordContext();
  const rawValue = record?.[source];

  if (rawValue) {
    if (typeof rawValue === 'string') {
      const wallMatch = WALL_CLOCK_TIME_RE.exec(rawValue.trim());
      if (wallMatch) {
        const hour = Number(wallMatch[1]);
        const minute = Number(wallMatch[2]);
        const second = wallMatch[3] ? Number(wallMatch[3]) : 0;
        const machineTime =
          globalThis.Temporal?.PlainTime?.from
            ? globalThis.Temporal.PlainTime.from({ hour, minute, second }).toString({
                smallestUnit: wallMatch[3] ? 'second' : 'minute',
              })
            : `${wallMatch[1]}:${wallMatch[2]}${wallMatch[3] ? `:${wallMatch[3]}` : ''}`;
        const localWallDate = new Date(2000, 0, 1, hour, minute, second);
        const formattedWall = formatWithIntl(localWallDate, locales, {
          ...options,
          timeZone: undefined,
        });

        return (
          <time className="time-field" dateTime={machineTime} aria-label={formattedWall}>
            {formattedWall}
          </time>
        );
      }
    }

    const time = rawValue instanceof Date ? rawValue : new Date(rawValue);
    if (!Number.isNaN(time.getTime())) {
      const formattedTime = formatWithIntl(time, locales, options);

      return (
        <time className="time-field" dateTime={time.toISOString()} aria-label={formattedTime}>
          {formattedTime}
        </time>
      );
    }
  }

  return (
    <span className="placeholder" aria-label="No time available">
      —
    </span>
  );
};

TimeField.propTypes = {
  source: PropTypes.string.isRequired,
  locales: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  options: PropTypes.object,
};
