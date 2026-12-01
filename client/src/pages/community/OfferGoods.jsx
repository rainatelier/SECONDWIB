import OfferItems from '../volunteer/OfferItems'

function OfferGoods() {
  return (
    <>
      <h1 className="page-title">Offer Goods</h1>
      <p className="page-sub">
        Share food, water, clothing and other relief goods. An administrator reviews every offer.
      </p>
      <OfferItems />
    </>
  )
}

export default OfferGoods