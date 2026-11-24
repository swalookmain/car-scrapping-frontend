import React from 'react';
import PropTypes from 'prop-types';
import { Box, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

/** The whole auction-to-sale path, in order. Keep in sync with the customer guide. */
const FLOW_TRAIL_STAGES = [
  { key: 'AUCTION', label: 'Auction' },
  { key: 'PAYMENT', label: 'Payment' },
  { key: 'DELIVERY', label: 'Delivery' },
  { key: 'GATE_PASS', label: 'Gate pass' },
  { key: 'YARD', label: 'Yard' },
  { key: 'DISMANTLING', label: 'Dismantling' },
  { key: 'PARTS', label: 'Parts' },
  { key: 'COD', label: 'COD' },
  { key: 'SALES', label: 'Sales' },
];

/**
 * Thin "you are here" trail. Stages before `current` show as done,
 * `current` is highlighted, the rest are muted.
 */
const FlowTrail = ({ current }) => {
  const currentIndex = FLOW_TRAIL_STAGES.findIndex((s) => s.key === current);

  return (
    <Box
      aria-label="Auction to sale progress"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 0.25,
        mb: 2,
        px: 1.25,
        py: 0.75,
        borderRadius: '8px',
        bgcolor: 'var(--color-grey-100, #f7f7f7)',
      }}
    >
      {FLOW_TRAIL_STAGES.map((stage, index) => {
        const isDone = currentIndex > -1 && index < currentIndex;
        const isCurrent = index === currentIndex;
        return (
          <React.Fragment key={stage.key}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
              {isDone && <CheckIcon sx={{ fontSize: 14, color: '#2e7d32' }} />}
              <Typography
                variant="caption"
                sx={{
                  fontWeight: isCurrent ? 700 : 500,
                  color: isCurrent ? '#1565c0' : isDone ? '#2e7d32' : 'text.secondary',
                  px: isCurrent ? 0.75 : 0,
                  py: isCurrent ? 0.15 : 0,
                  borderRadius: '10px',
                  bgcolor: isCurrent ? '#e3f2fd' : 'transparent',
                }}
              >
                {stage.label}
                {isCurrent ? ' (you are here)' : ''}
              </Typography>
            </Box>
            {index < FLOW_TRAIL_STAGES.length - 1 && (
              <ChevronRightIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
            )}
          </React.Fragment>
        );
      })}
    </Box>
  );
};

FlowTrail.propTypes = {
  current: PropTypes.oneOf(FLOW_TRAIL_STAGES.map((s) => s.key)),
};

export default FlowTrail;
