import React, { useId } from 'react';
import { useTranslate, CreateButton } from 'react-admin';
import { Typography, Box } from '@mui/material';

export const Empty = () => {
  const translate = useTranslate();
  const headingId = useId();

  return (
    <Box
      role="region"
      aria-labelledby={headingId}
      sx={{
        textAlign: 'center',
        m: 1,
        p: 3,
        border: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="h6" component="h2" id={headingId} sx={{ mb: 2 }}>
        {translate('myroot.empty')}
      </Typography>
      <CreateButton />
    </Box>
  );
};
