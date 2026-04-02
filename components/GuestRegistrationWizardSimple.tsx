'use client';

import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Button
} from '@mui/material';

interface SimpleGuestWizardProps {
  onComplete: (booking: any) => void;
  onCancel: () => void;
}

export default function SimpleGuestWizard({ onComplete, onCancel }: SimpleGuestWizardProps) {
  return (
    <Paper sx={{ p: 4, maxWidth: 600, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>
        Simple Guest Registration
      </Typography>
      <Typography>
        This is a simplified version to test component rendering.
      </Typography>
      <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
        <Button variant="contained" onClick={() => onComplete({ test: true })}>
          Complete Test
        </Button>
        <Button onClick={onCancel}>
          Cancel
        </Button>
      </Box>
    </Paper>
  );
}
