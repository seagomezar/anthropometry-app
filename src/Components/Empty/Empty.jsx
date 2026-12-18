import React, { useId } from 'react';
import { useTranslate, useResourceContext, useCreatePath } from 'react-admin';
import { Link } from 'react-router-dom';
import { Typography, Box, Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

export const Empty = () => {
  const translate = useTranslate();
  const resource = useResourceContext();
  const createPath = useCreatePath();
  const headingId = useId();
  const target = resource ? createPath({ resource, type: 'create' }) : null;

  return (
    <Box
      role="region"
      aria-labelledby={headingId}
      sx={{
        textAlign: 'center',
        my: 1.5,
        p: { xs: 2.5, sm: 3 },
        backgroundColor: '#f6f3ee',
        border: '1px solid rgba(3, 37, 23, 0.16)',
        borderRadius: 1,
      }}
    >
      <Typography
        variant="h6"
        component="h2"
        id={headingId}
        sx={{ mb: 2, color: '#032517', fontSize: { xs: '18px', sm: '20px' } }}
      >
        {translate('myroot.empty')}
      </Typography>
      {target && (
        <Button
          component={Link}
          to={target}
          variant="contained"
          startIcon={<AddIcon aria-hidden="true" />}
          sx={{
            minHeight: { xs: 48, sm: 40 },
            px: 2.5,
            backgroundColor: '#1b3b2b',
            color: '#fcf9f4',
            '&:hover': {
              backgroundColor: '#032517',
            },
          }}
        >
          {translate('ra.action.create', { _: 'Crear' })}
        </Button>
      )}
    </Box>
  );
};
