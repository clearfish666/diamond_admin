<template>
  <el-dialog title="订单详情" :visible.sync="visible" custom-class="diamond-order-detail" width="1000px" top="6vh" :close-on-click-modal="false">
    <template v-if="order">
      <div class="order-summary">
        <div><span class="muted">订单号</span><h3>{{ order.order_no }}</h3><el-tag :type="order.status==='verified'?'success':'info'">{{ statuses[order.status] || order.status }}</el-tag><span class="order-type">{{ types[order.product_type] }}</span></div>
        <div class="order-amount"><span class="muted">当前订单金额</span><strong>¥{{ order.order_amount }}</strong><small v-if="order.product_type==='loose'">散钻按实际称重结算，未称重明细为预估金额</small></div>
      </div>
      <h4>客户与交付信息</h4>
      <div class="order-info">
        <div><span>联系人</span>{{ order.contact_name || '—' }}</div>
        <div><span>联系电话</span>{{ order.contact_phone || '—' }}</div>
        <div><span>交付方式</span>{{ order.fulfillment_method==='delivery'?'配送上门':'到店提货' }}</div>
        <div><span>配送人员</span>{{ order.delivery_distributor ? order.delivery_distributor.nickname : (order.fulfillment_method==='delivery'?'待指派':'—') }}</div>
        <div><span>下单时间</span>{{ order.created_at || '—' }}</div>
        <div><span>预留截止</span>{{ order.reserve_expires_at || '—' }}</div>
        <div v-if="order.delivery_address" class="full"><span>收货地址</span>{{ order.delivery_address }}</div>
        <div v-if="order.remark" class="full"><span>订单备注</span>{{ order.remark }}</div>
      </div>
      <h4>购买商品 <span class="muted">{{ order.items.length }} 项</span></h4>
      <div v-for="item in order.items" :key="item.id" class="detail-item">
        <div class="item-heading"><div><strong>{{ item.snapshot.name }}</strong><p class="muted">规格编号 {{ item.snapshot.sku_no || '—' }}</p></div><div class="item-quantity">{{ item.quantity }}<small>{{ item.stock_unit==='grain'?'粒':'件' }}</small></div></div>
        <div class="item-specs"><span v-for="(value,key) in specifications(item)" :key="key"><em>{{ key }}</em>{{ value }}</span></div>
        <div class="item-pricing">
          <div><span>单价</span><strong>¥{{ item.unit_price }}<small>/{{ item.price_unit==='ct'?'ct':'件' }}</small></strong></div>
          <template v-if="item.product_type==='loose'">
            <div><span>预计总重量</span><strong>{{ item.estimated_weight_ct || item.total_weight_ct || '—' }}<small> ct</small></strong></div>
            <div><span>实际总重量</span><strong :class="{unweighed:!item.actual_weight_ct}">{{ item.actual_weight_ct ? item.actual_weight_ct+' ct' : '待称重' }}</strong></div>
          </template>
          <div><span>{{ item.product_type==='loose'&&!item.actual_weight_ct?'预计小计':'商品小计' }}</span><strong class="subtotal">¥{{ item.subtotal }}</strong></div>
        </div>
      </div>
    </template>
    <span slot="footer"><el-button type="primary" @click="visible=false">关闭详情</el-button></span>
  </el-dialog>
</template>

<script>
import { dimensionLabel } from '@/utils/diamondDimensions'

export default {
  data() {
    return { visible: false, order: null, statuses: { pending: '待核销', verified: '已核销', cancelled: '已取消' }, types: { loose: '培育散钻', single: '单颗钻石', jewelry: '成品钻饰' }}
  },
  methods: {
    open(order) { this.order = order; this.visible = true },
    specifications(item) {
      const spec = item.snapshot.spec || {}
      const attrs = item.snapshot.attrs || {}
      const values = { 形状: spec.shape, 尺寸: dimensionLabel(spec) ? dimensionLabel(spec) + ' mm' : attrs.quote_size, 颜色: spec.color, 净度: spec.clarity, 培育方式: spec.growth_type, 单粒参考重量: spec.unit_weight_ct ? spec.unit_weight_ct + ' ct' : null, 重量报价区间: attrs.quote_weight ? attrs.quote_weight + ' ct' : null, 克拉重量: spec.carat ? spec.carat + ' ct' : null, 证书编号: spec.certificate_no }
      return Object.keys(values).reduce((result, key) => { if (values[key]) result[key] = values[key]; return result }, {})
    }
  }
}
</script>

<style>
.diamond-order-detail.el-dialog { max-width: calc(100vw - 32px); border-radius: 10px; overflow: hidden; }
.diamond-order-detail .el-dialog__header { padding: 20px 24px; border-bottom: 1px solid #ebeef5; }
.diamond-order-detail .el-dialog__body { height: auto; max-height: 72vh; overflow-y: auto; padding: 24px; background: #f7f9fc; }
.diamond-order-detail .el-dialog__footer { padding: 16px 24px; border-top: 1px solid #ebeef5; }
.diamond-order-detail .muted { color: #909399; font-size: 12px; }
.diamond-order-detail .order-summary { display: flex; justify-content: space-between; gap: 20px; padding: 22px; background: #fff; border-radius: 8px; }
.diamond-order-detail h3 { margin: 8px 0 14px; font-size: 16px; overflow-wrap: anywhere; }
.diamond-order-detail h4 { margin: 24px 0 14px; font-size: 15px; color: #303133; }
.diamond-order-detail .order-type { margin-left: 12px; }
.diamond-order-detail .order-amount { display: flex; flex-direction: column; gap: 8px; text-align: right; }
.diamond-order-detail .order-amount strong { font-size: 28px; color: #b77926; }
.diamond-order-detail .order-amount small { color: #909399; font-size: 12px; }
.diamond-order-detail .order-info { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 24px; padding: 20px; background: #fff; border-radius: 8px; overflow-wrap: anywhere; }
.diamond-order-detail .order-info span { display: inline-block; min-width: 80px; color: #909399; }
.diamond-order-detail .full { grid-column: 1 / -1; }
.diamond-order-detail .detail-item { padding: 20px; margin-bottom: 14px; border: 1px solid #e9edf3; border-radius: 8px; background: #fff; }
.diamond-order-detail .item-heading { display: flex; justify-content: space-between; gap: 20px; }
.diamond-order-detail .item-heading strong { font-size: 15px; color: #303133; }
.diamond-order-detail .item-quantity { font-size: 26px; color: #303133; white-space: nowrap; font-weight: 600; }
.diamond-order-detail small { font-size: 12px; font-weight: 400; }
.diamond-order-detail .item-specs { display: flex; flex-wrap: wrap; gap: 10px; margin: 12px 0 18px; }
.diamond-order-detail .item-specs span { background: #f3f6fa; padding: 6px 10px; border-radius: 4px; }
.diamond-order-detail em { font-style: normal; color: #909399; margin-right: 8px; }
.diamond-order-detail .item-pricing { display: flex; flex-wrap: wrap; gap: 20px; border-top: 1px solid #ebeef5; padding-top: 16px; }
.diamond-order-detail .item-pricing div { flex: 1; min-width: 150px; display: flex; flex-direction: column; gap: 10px; }
.diamond-order-detail .item-pricing span { font-size: 12px; color: #909399; }
.diamond-order-detail .subtotal { color: #b77926; font-size: 18px; }
.diamond-order-detail .unweighed { color: #e6a23c; }
@media (max-width: 640px) {
  .diamond-order-detail .order-summary { flex-direction: column; }
  .diamond-order-detail .order-amount { text-align: left; }
  .diamond-order-detail .order-info { grid-template-columns: minmax(0, 1fr); }
}
</style>
