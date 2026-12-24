import { payment } from '../../lib/paypal.mjs'
export default (req,res) => payment(req,res,'capture')
