import React, { useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  useRecordContext,
  useGetManyReference,
  useTranslate,
} from 'react-admin';
import { Box, MenuItem, Select, Card, CardContent } from '@mui/material';
import LineChart from '../LineChart/LineChart';

const ISO_CALENDAR_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const compareEvaluationDates = (rawA, rawB) => {
  const strA = typeof rawA === 'string' ? rawA.trim() : '';
  const strB = typeof rawB === 'string' ? rawB.trim() : '';
  if (ISO_CALENDAR_DATE_RE.test(strA) && ISO_CALENDAR_DATE_RE.test(strB)) {
    if (strA !== strB) return strA < strB ? -1 : 1;
    return 0;
  }
  const dateA = strA ? Date.parse(strA) : NaN;
  const dateB = strB ? Date.parse(strB) : NaN;
  if (!Number.isNaN(dateA) && !Number.isNaN(dateB) && dateA !== dateB) {
    return dateA - dateB;
  }
  return 0;
};

const LineChartField = () => {
  const options = useRef([
    'creatinine',
    'dm_elbow',
    'dm_knee',
    'dm_wrist',
    'height',
    'plg_abdominal',
    'plg_armpit',
    'plg_calf',
    'plg_chest',
    'plg_subscapular',
    'plg_suprailiac',
    'plg_supraspinal',
    'plg_thigh',
    'plg_triceps',
    'prm_arm',
    'prm_calf',
    'prm_chest',
    'prm_hip',
    'prm_thigh',
    'prm_waist',
    't3_t4',
    'triglycerides',
    'uric_acid',
    'weight',
    'x',
    'y',
  ]);
  const record = useRecordContext();
  const translate = useTranslate();
  const [selectedOption, setSelectedOption] = useState('weight');
  const metricSelectLabel = translate('user_show.body_comp_progression', {
    _: 'Progresión de Composición Corporal',
  });

  const { data } = useGetManyReference(
    'measurement',
    {
      target: 'user_id',
      id: record?.id,
    },
    {
      enabled: Boolean(record?.id),
    }
  );

  const sortedData = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data.toSorted((a, b) => {
      const ctrlA = Number.parseInt(a.control, 10);
      const ctrlB = Number.parseInt(b.control, 10);
      if (!Number.isNaN(ctrlA) && !Number.isNaN(ctrlB) && ctrlA !== ctrlB) {
        return ctrlA - ctrlB;
      }
      return compareEvaluationDates(a?.evaluation_date, b?.evaluation_date);
    });
  }, [data]);

  const dataX = useMemo(
    () => sortedData.map((entry) => entry.evaluation_date),
    [sortedData]
  );

  const dataY = useMemo(
    () => sortedData.map((entry) => entry[selectedOption]),
    [sortedData, selectedOption]
  );

  if (!record) return null;

  return (
    <Card
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <Box
        sx={{
          p: { xs: 1.5, sm: 2 },
          pb: 0,
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        }}
      >
        <Select
          fullWidth
          variant="outlined"
          inputProps={{ 'aria-label': metricSelectLabel }}
          SelectDisplayProps={{ 'aria-label': metricSelectLabel }}
          size="small"
          onChange={(e) => {
            setSelectedOption(e.target.value);
          }}
          value={selectedOption}
          sx={{
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            '& .MuiSelect-select': {
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              pr: 4,
            },
          }}
        >
          {options.current.map((o) => (
            <MenuItem value={o} key={o}>
              {translate('resources.measurement.fields.' + o)}
            </MenuItem>
          ))}
        </Select>
      </Box>
      <CardContent
        sx={{
          p: { xs: 1.5, sm: 2 },
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        }}
      >
        <LineChart
          title={selectedOption}
          x={dataX}
          y={dataY}
          translationSource="resources.measurement.fields."
        />
      </CardContent>
    </Card>
  );
};

LineChartField.propTypes = {
  source: PropTypes.string,
};

export default LineChartField;
