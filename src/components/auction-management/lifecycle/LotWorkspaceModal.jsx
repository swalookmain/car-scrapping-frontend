import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Alert, Box, Button, Chip, CircularProgress, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import NormalModal from '../../../ui/NormalModal';
import { auctionsApi } from '../../../services/api';
import AuthorizationLetterStatus from '../../authorization-letters/AuthorizationLetterStatus';
import FlowTrail from '../../common/FlowTrail';
import LotOutcomeFields from './LotOutcomeFields';
import LotPaymentPanel from './LotPaymentPanel';
import LotDeliveryPanel from './LotDeliveryPanel';
import LotGatePassPanel from './LotGatePassPanel';
import LotRcmPanel from './LotRcmPanel';
import { LotPanelBareContext } from './lotPanelContext';
import {
  JOURNEY_STATE_STYLES,
  LIFECYCLE_ACTIONS,
  NEXT_STEP_TO_TRAIL_STAGE,
  OUTCOME_COLORS,
  PAYMENT_STATUS_COLORS,
  STEP_HELP,
} from './lotLifecycleConstants';

const STATE_ICONS = {
  DONE: CheckCircleIcon,
  CURRENT: RadioButtonCheckedIcon,
  PENDING: RadioButtonUncheckedIcon,
  LOCKED: LockOutlinedIcon,
  NOT_APPLICABLE: RemoveCircleOutlineIcon,
};

const lotIdOf = (lot) => String(lot?._id || lot?.id || '');

const lotTitle = (lot) =>
  `Lot ${lot.lotNumber ?? ''}${lot.lotName ? ` — ${lot.lotName}` : ''}`.trim();

/** A lot is closed (rejected / left) when none of its steps apply any more */
const isClosedLot = (lot) => Boolean(lot?.journey?.some((s) => s.state === 'NOT_APPLICABLE'));

/** Short line shown under each lot in the lot list */
const lotSummary = (lot) => {
  if (isClosedLot(lot)) return (lot.outcomeStatus || 'Closed').replace(/_/g, ' ');
  if (lot.nextStep && lot.nextStep.key !== 'READY_FOR_YARD') return `Next: ${lot.nextStep.label}`;
  return lot.readyForYard ? 'Ready for yard' : 'All steps done';
};

/** Step 1 form: what happened to the lot */
const LotStatusStep = ({ lot, auctionId }) => {
  const queryClient = useQueryClient();
  const editable = lot.editable !== false && !lot.locked;
  const [form, setForm] = useState(() => ({
    lotId: lotIdOf(lot),
    outcomeStatus: lot.outcomeStatus || 'PENDING',
    totalAmount: lot.deal?.totalAmount ?? '',
    preEmdAmount: lot.preEmdAmount ?? lot.deal?.preEmdAmount ?? '',
    dealClosedAt: lot.deal?.dealClosedAt ? String(lot.deal.dealClosedAt).slice(0, 16) : '',
    paymentDueDate: lot.deal?.paymentDueDate
      ? String(lot.deal.paymentDueDate).slice(0, 10)
      : undefined,
  }));

  const mutation = useMutation({
    mutationFn: (payload) => auctionsApi.updateLotOutcome(auctionId, payload),
    onSuccess: () => {
      toast.success('Lot status saved');
      queryClient.invalidateQueries({ queryKey: ['auction-lifecycle', auctionId] });
      queryClient.invalidateQueries({ queryKey: ['auctions'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Update failed'),
  });

  const handleSave = () => {
    const isDealDone = form.outcomeStatus === 'DEAL_DONE';
    mutation.mutate({
      lots: [
        {
          lotId: form.lotId,
          outcomeStatus: form.outcomeStatus,
          ...(isDealDone
            ? {
                totalAmount: Number(form.totalAmount),
                preEmdAmount: form.preEmdAmount !== '' ? Number(form.preEmdAmount) : undefined,
                dealClosedAt: form.dealClosedAt
                  ? new Date(form.dealClosedAt).toISOString()
                  : undefined,
                paymentDueDate: form.paymentDueDate || undefined,
              }
            : {}),
        },
      ],
    });
  };

  return (
    <Box>
      {!editable && (
        <Alert severity="info" sx={{ mb: 2 }}>
          This lot was saved as {(lot.outcomeStatus || '').replace(/_/g, ' ')} and can no longer be
          changed.
        </Alert>
      )}
      <LotOutcomeFields lot={lot} value={form} onChange={setForm} disabled={!editable} />
      {editable && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={mutation.isPending}
            sx={{ textTransform: 'none' }}
          >
            {mutation.isPending ? 'Saving…' : 'Save and continue'}
          </Button>
        </Box>
      )}
    </Box>
  );
};

LotStatusStep.propTypes = {
  lot: PropTypes.object.isRequired,
  auctionId: PropTypes.string.isRequired,
};

const LotWorkspaceModal = ({
  open,
  onClose,
  auctionId,
  initialLotId,
  initialAction,
  onGoToYard,
  onCreateAuthLetter,
  onViewAuthLetter,
  onDownloadAuthLetter,
}) => {
  const [selectedLotId, setSelectedLotId] = useState(null);
  // choice = the step the user opened by hand. It only holds while the lot's
  // "next step" is unchanged, so after a save the screen moves on by itself.
  const [choice, setChoice] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['auction-lifecycle', auctionId],
    queryFn: () => auctionsApi.getLifecycle(auctionId),
    enabled: open && !!auctionId,
  });

  const lifecycle = data?.data || data;
  const lots = useMemo(() => lifecycle?.lots || [], [lifecycle]);
  const auction = lifecycle?.auction;

  const defaultLotId = useMemo(() => {
    if (initialLotId && lots.some((l) => lotIdOf(l) === String(initialLotId))) {
      return String(initialLotId);
    }
    const needsWork = lots.find((l) => l.nextStep && l.nextStep.key !== 'READY_FOR_YARD');
    return lotIdOf(needsWork || lots[0]);
  }, [lots, initialLotId]);

  const currentLotId = selectedLotId || defaultLotId;
  const lot = lots.find((l) => lotIdOf(l) === currentLotId) || null;
  const journey = lot?.journey || [];
  const nextKey = lot?.nextStep?.key ?? null;

  // Apply the step we were asked to open once, using the lot's next step as the anchor.
  if (open && lot && choice === null && initialAction && !selectedLotId) {
    setChoice({ lotId: currentLotId, action: initialAction, nextKey });
  }

  const choiceStillValid = choice && choice.lotId === currentLotId && choice.nextKey === nextKey;
  const activeAction = choiceStillValid ? choice.action : lot?.nextStep?.action ?? null;

  const handleClose = () => {
    setSelectedLotId(null);
    setChoice(null);
    onClose();
  };

  const selectLot = (id) => {
    setSelectedLotId(id);
    setChoice(null);
  };

  const openStep = (step) => {
    setChoice({
      lotId: currentLotId,
      action: choice?.action === step.action && choiceStillValid ? null : step.action,
      nextKey,
    });
  };

  const goToNextLot = () => {
    if (lots.length < 2) return;
    const index = lots.findIndex((l) => lotIdOf(l) === currentLotId);
    for (let i = 1; i <= lots.length; i += 1) {
      const candidate = lots[(index + i) % lots.length];
      if (candidate.nextStep && candidate.nextStep.key !== 'READY_FOR_YARD') {
        selectLot(lotIdOf(candidate));
        return;
      }
    }
    toast.success('Every lot is done or ready for the yard');
  };

  const renderStepForm = (step) => {
    switch (step.action) {
      case LIFECYCLE_ACTIONS.UPDATE_LOT_STATUS:
        return <LotStatusStep key={currentLotId} lot={lot} auctionId={auctionId} />;
      case LIFECYCLE_ACTIONS.UPDATE_PAYMENT:
        return <LotPaymentPanel lots={[lot]} auctionId={auctionId} />;
      case LIFECYCLE_ACTIONS.UPDATE_DELIVERY:
        return (
          <Box>
            <LotDeliveryPanel lots={[lot]} auction={auction} auctionId={auctionId} />
            <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #eee' }}>
              <AuthorizationLetterStatus
                auctionId={auctionId}
                onCreate={() => onCreateAuthLetter?.(auctionId)}
                onView={onViewAuthLetter}
                onDownload={onDownloadAuthLetter}
              />
            </Box>
          </Box>
        );
      case LIFECYCLE_ACTIONS.ADD_GATE_PASS:
        return (
          <Box>
            {lot.readyForYard && (
              <Alert severity="success" sx={{ mb: 2 }}>
                Gate pass saved. This lot is ready to park in the yard.
              </Alert>
            )}
            <LotGatePassPanel lots={[lot]} auctionId={auctionId} />
          </Box>
        );
      case LIFECYCLE_ACTIONS.ADD_RCM:
        return <LotRcmPanel lots={[lot]} auctionId={auctionId} />;
      default:
        return null;
    }
  };

  const openStepCount = journey.filter(
    (s) => s.state !== 'NOT_APPLICABLE' && !s.optional,
  ).length;
  const doneStepCount = journey.filter((s) => s.state === 'DONE' && !s.optional).length;
  const trailStage = NEXT_STEP_TO_TRAIL_STAGE[lot?.nextStep?.key];

  const renderLotList = () => (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'row', md: 'column' },
        gap: 1,
        overflowX: { xs: 'auto', md: 'visible' },
        width: { md: 240 },
        flex: 'none',
      }}
    >
      <Typography
        variant="caption"
        sx={{ display: { xs: 'none', md: 'block' }, color: 'text.secondary', fontWeight: 700 }}
      >
        LOTS IN THIS AUCTION
      </Typography>
      {lots.map((l) => {
        const id = lotIdOf(l);
        const selected = id === currentLotId;
        return (
          <Box
            key={id}
            role="button"
            tabIndex={0}
            onClick={() => selectLot(id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') selectLot(id);
            }}
            sx={{
              cursor: 'pointer',
              px: 1.5,
              py: 1,
              minWidth: { xs: 160, md: 'auto' },
              borderRadius: '10px',
              border: '1px solid',
              borderColor: selected ? '#1565c0' : 'var(--color-grey-200, #eee)',
              bgcolor: selected ? '#e3f2fd' : '#fff',
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {lotTitle(l)}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {lotSummary(l)}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );

  const renderStep = (step, index) => {
    const style = JOURNEY_STATE_STYLES[step.state] || JOURNEY_STATE_STYLES.LOCKED;
    const Icon = STATE_ICONS[step.state] || LockOutlinedIcon;
    const openable = step.state !== 'LOCKED' && step.state !== 'NOT_APPLICABLE';
    const isActive = openable && activeAction === step.action;
    return (
      <Box
        key={step.key}
        sx={{
          border: '1px solid',
          borderColor: isActive ? '#1565c0' : 'var(--color-grey-200, #eee)',
          borderRadius: '10px',
          bgcolor: isActive ? '#fafcff' : '#fff',
          opacity: openable ? 1 : 0.7,
        }}
      >
        <Box
          role={openable ? 'button' : undefined}
          tabIndex={openable ? 0 : undefined}
          onClick={openable ? () => openStep(step) : undefined}
          onKeyDown={
            openable
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') openStep(step);
                }
              : undefined
          }
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            px: 1.5,
            py: 1,
            cursor: openable ? 'pointer' : 'default',
          }}
        >
          <Icon fontSize="small" sx={{ color: style.color }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: step.state === 'CURRENT' ? 700 : 600 }}>
              {index + 1}. {step.label}
              {step.optional ? ' (optional)' : ''}
            </Typography>
            {!openable && step.lockedReason && (
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {step.lockedReason}
              </Typography>
            )}
          </Box>
          <Chip
            size="small"
            label={style.label}
            sx={{ bgcolor: style.bg, color: style.color, fontWeight: 600 }}
          />
          {openable && (
            <Typography variant="caption" sx={{ color: '#1565c0', fontWeight: 600 }}>
              {isActive ? 'Hide' : step.state === 'DONE' ? 'View / edit' : 'Open'}
            </Typography>
          )}
        </Box>
        {isActive && (
          <Box sx={{ px: 1.5, pb: 1.5 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
              {STEP_HELP[step.action]}
            </Typography>
            <LotPanelBareContext.Provider value>{renderStepForm(step)}</LotPanelBareContext.Provider>
          </Box>
        )}
      </Box>
    );
  };

  const renderYardCard = () => {
    if (!lot || isClosedLot(lot)) return null;
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
          px: 1.5,
          py: 1,
          borderRadius: '10px',
          border: '1px solid',
          borderColor: lot.readyForYard ? '#2e7d32' : 'var(--color-grey-200, #eee)',
          bgcolor: lot.readyForYard ? '#e8f5e9' : '#fff',
          opacity: lot.readyForYard ? 1 : 0.7,
        }}
      >
        {lot.readyForYard ? (
          <CheckCircleIcon fontSize="small" sx={{ color: '#2e7d32' }} />
        ) : (
          <LockOutlinedIcon fontSize="small" sx={{ color: '#757575' }} />
        )}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Park this lot in the yard
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {lot.readyForYard
              ? 'All set. Go to Yard Management to park the vehicles.'
              : lot.yardBlockedReason || 'Finish the steps above first.'}
          </Typography>
        </Box>
        {lot.readyForYard && onGoToYard && (
          <Button
            variant="contained"
            color="success"
            size="small"
            onClick={onGoToYard}
            sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
          >
            Go to Yard
          </Button>
        )}
      </Box>
    );
  };

  const payColors =
    PAYMENT_STATUS_COLORS[lot?.payment?.paymentStatus] || PAYMENT_STATUS_COLORS.NOT_PAID;
  const outcomeColors = OUTCOME_COLORS[lot?.outcomeStatus] || OUTCOME_COLORS.PENDING;

  return (
    <NormalModal
      open={open}
      onClose={handleClose}
      title={auction?.auctionNumber ? `Auction ${auction.auctionNumber} — lot steps` : 'Lot steps'}
      maxWidth="lg"
      actions={
        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end', width: '100%' }}>
          <Button variant="text" onClick={() => refetch()} sx={{ textTransform: 'none' }}>
            Refresh
          </Button>
          {lots.length > 1 && (
            <Button variant="outlined" onClick={goToNextLot} sx={{ textTransform: 'none' }}>
              Next lot that needs work
            </Button>
          )}
          <Button variant="contained" onClick={handleClose} sx={{ textTransform: 'none' }}>
            Close
          </Button>
        </Box>
      }
    >
      {isLoading || !lot ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          {isLoading ? (
            <CircularProgress />
          ) : (
            <Typography color="text.secondary">No lots found for this auction.</Typography>
          )}
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
          {lots.length > 1 && renderLotList()}
          <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1,
              }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {lotTitle(lot)}
                </Typography>
                {openStepCount > 0 && (
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {doneStepCount} of {openStepCount} required steps done
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Chip
                  size="small"
                  label={(lot.outcomeStatus || 'PENDING').replace(/_/g, ' ')}
                  sx={{ bgcolor: outcomeColors.bg, color: outcomeColors.color, fontWeight: 600 }}
                />
                {lot.outcomeStatus === 'DEAL_DONE' && (
                  <Chip
                    size="small"
                    label={(lot.payment?.paymentStatus || 'NOT_PAID').replace(/_/g, ' ')}
                    sx={{ bgcolor: payColors.bg, color: payColors.color, fontWeight: 600 }}
                  />
                )}
              </Box>
            </Box>
            {trailStage && <FlowTrail current={trailStage} />}
            {journey.map(renderStep)}
            {renderYardCard()}
          </Box>
        </Box>
      )}
    </NormalModal>
  );
};

LotWorkspaceModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  auctionId: PropTypes.string,
  initialLotId: PropTypes.string,
  initialAction: PropTypes.string,
  onGoToYard: PropTypes.func,
  onCreateAuthLetter: PropTypes.func,
  onViewAuthLetter: PropTypes.func,
  onDownloadAuthLetter: PropTypes.func,
};

export default LotWorkspaceModal;
