const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('a double click starts one order and opens that booking instead of the first receipt',async()=>{
  let orders=0,confirmations=0,checkout,screen;
  const key='rzp_test_fixture';
  const service={
    checkoutConfig: async()=>({key,testMode:true}),
    createBooking:async(_,token)=>{
      assert.ok(token.startsWith('chk-'));
      orders++;
      return {key,result:{_id:'new'},payment:{id:'order_fixture',amount:100,currency:'INR'}};
    },
    confirmBooking:async()=>{confirmations++}
  };
  const ctx={
    crypto:require('crypto'),state:{tierQty:{tier:1}},actions:{},view:{},data:{tickets:[]},
    current:()=>({title:'Test',date:'Today',location:'Example',id:'event',tiers:[{_id:'tier',ticketPrice:1}]}),
    icon:()=>"",popup(){},closeSheet(){},show(name){screen=name},$:()=>null,escapeHTML:String,
    InstantApiClient:{getSession:()=>({authenticated:true,user:{_id:'customer'}})},
    InstantServices:{CheckoutService:service},
    InstantIntegration:{toast(msg){throw Error(msg)},loadUserBookings:async(refresh,ids)=>{
      assert.equal(refresh,true);
      assert.equal(ids.join(","),"new");
      ctx.data.tickets=['old','new'].map(bookingId=>({_api:{bookingId}}));
    }},
    Razorpay:class {constructor(options){checkout=options} on(){} open(){}}
  };
  ctx.window=ctx;
  vm.runInNewContext(fs.readFileSync(__dirname+'/api/payment.js','utf8'),ctx);
  await Promise.all([ctx.InstantPayment.startCheckout(),ctx.InstantPayment.startCheckout()]);
  assert.equal(orders,1);
  await checkout.handler({razorpay_order_id:'order_fixture',razorpay_payment_id:'payment_mock',razorpay_signature:'signature_mock'});
  assert.equal(confirmations,1);
  await ctx.actions.purchasePass(null,{isConnected:true});
  assert.equal(screen,'receipt');
  assert.equal(ctx.state.ticket,1);
});
