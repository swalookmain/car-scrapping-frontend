import { Link, Typography } from '@mui/material';
import AdminLayout from '../../layout/AdminLayout';
import { AUCTION_GUIDE_URL, AUCTION_GUIDE_FILENAME } from '../../constants/guides';
import Breadcrumb from '../../ui/Breadcrumb';
import AuctionTable from '../../components/auction-management/AuctionTable';

export default function Auctions() {
  return (
    <AdminLayout>
      <div className="flex flex-col gap-6 overflow-hidden">
        <Breadcrumb
          title="Auctions"
          items={[
            { label: 'Auction Management', path: '/auctions' },
            { label: 'Auctions' },
          ]}
        />
        <Typography variant="body2" sx={{ color: 'var(--color-grey-600)' }}>
          New to auctions? Follow the <strong>Next step</strong> shown on each auction.{' '}
          <Link href={AUCTION_GUIDE_URL} download={AUCTION_GUIDE_FILENAME} underline="always">
            How it works (PDF)
          </Link>
        </Typography>
        <div className="grid grid-cols-1 gap-6 overflow-hidden">
          <div className="col-span-1 overflow-hidden">
            <AuctionTable />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
