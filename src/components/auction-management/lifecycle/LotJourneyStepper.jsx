import React from 'react';
import PropTypes from 'prop-types';
import { Box, Button, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { JOURNEY_STATE_STYLES } from './lotLifecycleConstants';

const STATE_ICONS = {
  DONE: CheckCircleIcon,
  CURRENT: RadioButtonCheckedIcon,
  PENDING: RadioButtonUncheckedIcon,
  LOCKED: LockOutlinedIcon,
  NOT_APPLICABLE: RemoveCircleOutlineIcon,
};

/**
 * Renders the per-lot journey computed by the backend.
 * Locked steps stay visible with the reason, so users always see what comes next.
 */
const LotJourneyStepper = ({ journey, readyForYard, yardBlockedReason, onAction, onGoToYard }) => {
  const steps = Array.isArray(journey) ? journey : [];
  if (!steps.length) return null;

  return (
    <Box
      aria-label="Lot steps"
      sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mb: 1.5 }}
    >
      {steps.map((step, index) => {
        const style = JOURNEY_STATE_STYLES[step.state] || JOURNEY_STATE_STYLES.LOCKED;
        const Icon = STATE_ICONS[step.state] || LockOutlinedIcon;
        const actionable = step.state === 'CURRENT' || step.state === 'PENDING';
        const detail =
          step.state === 'LOCKED' || step.state === 'NOT_APPLICABLE'
            ? step.lockedReason
            : step.optional && step.state !== 'DONE'
              ? 'Optional'
              : null;

        return (
          <Box
            key={step.key}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              px: 1.25,
              py: 0.75,
              borderRadius: '8px',
              bgcolor: step.state === 'CURRENT' ? style.bg : 'transparent',
              border: '1px solid',
              borderColor: step.state === 'CURRENT' ? style.color : 'var(--color-grey-200, #eee)',
              opacity: step.state === 'LOCKED' || step.state === 'NOT_APPLICABLE' ? 0.75 : 1,
            }}
          >
            <Icon fontSize="small" sx={{ color: style.color }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: step.state === 'CURRENT' ? 700 : 500 }}>
                {index + 1}. {step.label}
              </Typography>
              {detail && (
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {detail}
                </Typography>
              )}
            </Box>
            <Typography
              variant="caption"
              sx={{
                px: 1,
                py: 0.25,
                borderRadius: '10px',
                bgcolor: style.bg,
                color: style.color,
                fontWeight: 600,
              }}
            >
              {style.label}
            </Typography>
            {actionable && onAction && (
              <Button
                size="small"
                variant={step.state === 'CURRENT' ? 'contained' : 'outlined'}
                onClick={() => onAction(step.action)}
                sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
              >
                {step.state === 'CURRENT' ? `Next: ${step.label}` : 'Open'}
              </Button>
            )}
          </Box>
        );
      })}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          px: 1.25,
          py: 0.75,
          borderRadius: '8px',
          border: '1px solid',
          borderColor: readyForYard ? '#2e7d32' : 'var(--color-grey-200, #eee)',
          bgcolor: readyForYard ? '#e8f5e9' : 'transparent',
          opacity: readyForYard ? 1 : 0.75,
        }}
      >
        {readyForYard ? (
          <CheckCircleIcon fontSize="small" sx={{ color: '#2e7d32' }} />
        ) : (
          <LockOutlinedIcon fontSize="small" sx={{ color: '#757575' }} />
        )}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: readyForYard ? 700 : 500 }}>
            Park in yard
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {readyForYard
              ? 'Fully paid and gate pass uploaded. Vehicles can be parked in the yard.'
              : yardBlockedReason || 'Complete the steps above first'}
          </Typography>
        </Box>
        {readyForYard && onGoToYard && (
          <Button
            size="small"
            variant="contained"
            color="success"
            onClick={onGoToYard}
            sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
          >
            Go to Yard
          </Button>
        )}
      </Box>
    </Box>
  );
};

LotJourneyStepper.propTypes = {
  journey: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      action: PropTypes.string,
      state: PropTypes.string.isRequired,
      optional: PropTypes.bool,
      lockedReason: PropTypes.string,
    }),
  ),
  readyForYard: PropTypes.bool,
  yardBlockedReason: PropTypes.string,
  onAction: PropTypes.func,
  onGoToYard: PropTypes.func,
};

export default LotJourneyStepper;
