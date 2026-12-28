/* Kongsi untuk skrip deploy MYRIDERKU (dijalankan dalam GitHub Actions). */
import { execSync } from 'node:child_process';
export const PROJECT = process.env.PROJECT || 'riderkb-fe7e1';
export const SITE = process.env.SITE || 'riderkb-fe7e1';
export const LIVE = 'https://' + SITE + '.web.app';
export const REGION = 'asia-southeast1';
export const FN_BASE = `https://${REGION}-${PROJECT}.cloudfunctions.net/`;
/* Fungsi V93 (functions/index.js). Semua di-deploy; fungsi pembayaran kekal fail-closed tanpa kunci Billplz sebenar. */
export const FUNCTIONS = ['acceptOrder','semangat','semangatHarian','vendorBaharu','akademi','flash','pasar','voucher', 'kadCop', 'siaranKedai', 'bilaBuka','berita','rajaJemput','untukAnda','laporanVendor','bandar','waktuNiaga','riderStandby','pantas','kadQr','percaya','bajet','riderKegemaran','kedaiSibuk','resit','petunjuk','pencapaian','nilaiRider','mainan','masaSedia','rehatKedai','kegemaran','kongsiSyif','ramalanSibuk','akademiVendor','jagaMotor','jawapanKedai','tanpaPlastik','penandaAras','selamatPulang','pelanMakan','troli','grup','wrapped','ulang','gerai','adminKpi','adminGoogle','rumah','jadual','petaRider','katering','hot','tuntutan','penjaga','bukti','kedaiPro','hantar','borong','tolong','vip','titik','servis','cadangan','sumbang','riderAktif','cabutan','jana','langganan','beramai','ebaucar','kualiti','dutaBoard','releaseCodReservation','updateVendorOrderStatus','adminAdjustRiderWallet','riderUpdateOrderStatus','riderMarkArrival','customerConfirmReceipt','getCustomerSession','saveCustomerProfile','adminListCustomers','adminSetCustomerBlocked','createCustomerOrder','listRiderOrders','startWhatsAppOtp','verifyWhatsAppOtp','listCustomerOrders','customerCancelOrder','riderDeclineOrder','createMarketplaceOrder','cancelMarketplaceOrder','riderSaveProof','riderPublishLocation','pembimbingMe','pembimbingClaim','pembimbingDevice','pembimbingDashboard','affiliateProducts','affVideo','refClick','adminListRewards','adminAffiliates','adminReviewReward','adminResolveFlag','adminApplyLedger','adminLedgerSummary','adminSettleOrder','paymentCreate','paymentStatus','billplzWebhook','adminReconcilePayments','withdrawRequest','adminReviewWithdrawal','chatSend','chatFetch','vendorSetCover','shopCover','rateOrder','adminRebuildShopRatings','perfMe','perfBoard','adminPerfConfig','aiStatus','aiAsk','adminAiConfig','adminAiUsage','featureFlags','adminFeatureFlags','social','adminSocial','grow','adminGrow','hebahan','adminHebahan','support','adminSupport','adminImgRetention','riderOsStatus','riderSetUi','adminRiderOs','pushConfig','pushRegister','pushUnregister','adminPush','productImageSign','productImagesSet','adminImageStatus','bankGet','bankSave','adminBankList','adminBankReview','customerGetPayment','submitPaymentProof','adminListPendingPayments','adminGetPaymentProof','adminVerifyManualPayment','adminRejectPaymentProof','adminSavePaymentSettings'];
/* Pencetus RTDB (bukan HTTP — tidak diprob melalui URL) */
export const TRIGGERS = ['pushOnOrder','pushOnDispatch','pushOnVorder','socialOnMenu','socialOnShopPromo','langgananJana','skorKedai','tbAuto','cartRemind','rinduHarian','laporanMingguan','repeatRemind','superGeraiDaily','jadualRemind','socialWeeklyAward','imgRetention','productImagesOnMenu'];
export const HTTP_FUNCTIONS = ['refClick','billplzWebhook','shopCover'];
export const PAGES = ['index.html','customer.html','customer-shop.html','customer-track.html','rider.html','vendor.html','admin.html','pembimbing.html','pengeluaran.html','admin-kewangan.html','bayaran.html','admin-ai.html','admin-ciri.html','komuniti.html','admin-komuniti.html','pasar.html','wrapped.html','menu-harian.html','peta-rider.html','admin-tuntutan.html','admin-penjaga.html','admin-kedaipro.html','borong.html','admin-borong.html','vip.html','servis.html','admin-servis.html','cadangan.html','admin-cadangan.html','admin-sumbang.html','admin-cabutan.html','cabutan.html','jana.html','langganan.html','beramai.html','ebaucar.html','bazar.html','ulasan.html', 'runner.html', 'hantar-makanan.html', 'kerja-rider.html', 'jual-online.html', 'delivery-malaysia.html','admin-pasar.html','admin-bandar.html','admin-cuti.html','admin-percaya.html','admin-google.html','resit.html','qr.html','bank.html'];
export const sh = (c) => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
export const sha256 = async (buf) => { const { createHash } = await import('node:crypto'); return createHash('sha256').update(buf).digest('hex'); };
export async function get(url, opt = {}) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { redirect: 'follow', ...opt, signal: AbortSignal.timeout(20000) }); return { status: r.status, buf: Buffer.from(await r.arrayBuffer()), headers: r.headers, url: r.url }; }
    catch (e) { if (i === 2) return { status: 0, buf: Buffer.alloc(0), err: String(e.message || e) }; await new Promise((s) => setTimeout(s, 1500 * (i + 1))); }
  }
}
/* Sonda callable tanpa log masuk: tiada kesan sampingan; 404 = fungsi tiada. */
export async function probeFunction(name) {
  const http = HTTP_FUNCTIONS.includes(name);
  const r = await get(FN_BASE + name, http ? { method: 'GET' } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"data":{}}' });
  let detail = ''; try { const j = JSON.parse(r.buf.toString()); detail = (j.error && (j.error.status || j.error.message)) || (j.result ? 'OK' : ''); } catch (_) { detail = r.buf.toString().slice(0, 60).replace(/\s+/g, ' '); }
  return { name, status: r.status, exists: r.status !== 404 && r.status !== 0, detail };
}
