<template>
  <div class="app-container">
    <h2>散货配货配置</h2>
    <el-alert title="区间报价也会显示，缺少的实际尺寸或单粒重量会标为待补充。" :closable="false" />
    <el-tabs v-model="category" @tab-click="changeCategory"><el-tab-pane name="loose_white" label="培白散货" /><el-tab-pane name="loose_color" label="培彩散货" /></el-tabs>
    <el-form inline class="filters" @submit.native.prevent="search">
      <el-form-item label="关键词"><el-input v-model="filters.search" clearable placeholder="编号、形状、尺寸或报价范围" @keyup.enter.native="search" /></el-form-item>
      <el-form-item label="形状"><el-select v-model="filters.shape" clearable filterable placeholder="全部形状"><el-option v-for="item in shapes" :key="item.id" :label="item.name" :value="item.name" /></el-select></el-form-item>
      <el-form-item v-if="category==='loose_color'" label="颜色"><el-select v-model="filters.color" clearable placeholder="全部颜色"><el-option v-for="item in colors" :key="item.id" :label="item.name" :value="item.name" /></el-select></el-form-item>
      <el-form-item label="类型"><el-select v-model="filters.growth_type" clearable placeholder="全部类型"><el-option label="HPHT" value="HPHT" /><el-option label="CVD" value="CVD" /></el-select></el-form-item>
      <el-form-item label="净度"><el-select v-model="filters.clarity" clearable placeholder="全部净度"><el-option label="VVS-VS" value="VVS-VS" /><el-option label="SI" value="SI" /></el-select></el-form-item>
      <el-form-item label="状态"><el-select v-model="filters.enabled" clearable placeholder="全部状态"><el-option label="上架" value="1" /><el-option label="停用" value="0" /></el-select></el-form-item>
      <el-form-item><el-button type="primary" @click="search">查询</el-button><el-button @click="reset">重置</el-button></el-form-item>
    </el-form>
    <div class="actions"><el-button @click="load">刷新</el-button><el-button v-if="canEdit" type="primary" @click="edit()">新增配货配置</el-button><loose-price-import :can-edit="canEdit" @imported="search" /></div>
    <el-alert v-if="loadError" :title="loadError" type="error" :closable="false" show-icon />
    <el-table v-loading="loading" :data="lines" border empty-text="暂无符合条件的散货规格" style="margin-top:20px">
      <el-table-column prop="sku_no" label="规格编号" min-width="180" />
      <el-table-column prop="shape" label="形状" min-width="95" />
      <el-table-column v-if="category==='loose_color'" prop="color" label="颜色" />
      <el-table-column prop="size" label="尺寸 / 尺寸范围 mm" min-width="155" />
      <el-table-column prop="growthType" label="类型" width="85" />
      <el-table-column prop="quoteBasis" label="原报价范围" min-width="165" />
      <el-table-column prop="weight" label="单粒 ct" min-width="100" />
      <el-table-column prop="clarity" label="净度" width="90" />
      <el-table-column prop="price" label="元/ct" min-width="100" />
      <el-table-column prop="stock" label="库存（粒）" min-width="100" />
      <el-table-column label="状态" width="85"><template slot-scope="{row}"><el-tag :type="row.enabled?'success':'info'">{{ row.enabled?'上架':'停用' }}</el-tag></template></el-table-column>
      <el-table-column label="操作" width="135" fixed="right"><template slot-scope="{row}"><el-button v-if="canEdit" type="text" @click="edit(row.product)">编辑配货配置</el-button></template></el-table-column>
    </el-table>
    <el-pagination class="pagination" background :current-page="page" :page-size="20" :total="total" layout="total, prev, pager, next, jumper" @current-change="changePage" />
    <el-dialog title="散货规格价格表" :visible.sync="visible" width="94%" :close-on-click-modal="false"><el-switch v-model="enabled" active-text="开放配货" /><loose-editor ref="editor" :shapes="shapes" :colors="colors" :colored="category==='loose_color'" /><span slot="footer"><el-button @click="visible=false">取消</el-button><el-button :loading="saving" type="primary" @click="save">保存配置</el-button></span></el-dialog>
  </div>
</template>
<script>
import { dimensionLabel } from '@/utils/diamondDimensions'
import LooseEditor from './LooseEditor'
import LoosePriceImport from './LoosePriceImport'
import { diamondGet, diamondPost } from '@/api/diamond'

const emptyFilters = () => ({ search: '', shape: '', color: '', growth_type: '', clarity: '', enabled: '' })

export default {
  components: { LooseEditor, LoosePriceImport },
  data() {
    return { category: 'loose_white', categories: [], shapes: [], colors: [], skus: [], filters: emptyFilters(), page: 1, total: 0, requestId: 0, loading: false, loadError: '', saving: false, visible: false, product: null, enabled: true }
  },
  computed: {
    canEdit() {
      try { return JSON.parse(localStorage.getItem('permissionsList') || '[]').includes('DiamondGoodsEdit') } catch (e) { return false }
    },
    lines() {
      return this.skus.map(sku => {
        const spec = sku.spec || {}
        const attrs = sku.attrs || {}
        const product = sku.product || {}
        return { ...sku, product, shape: spec.shape || '待补充', color: spec.color || '—',
          size: dimensionLabel(spec) || attrs.quote_size || '待补充', growthType: spec.growth_type || 'HPHT',
          quoteBasis: [attrs.quote_size ? '尺寸 ' + attrs.quote_size + ' mm' : '', attrs.quote_weight ? '重量 ' + attrs.quote_weight + ' ct' : ''].filter(Boolean).join(' / ') || '—',
          weight: Number(spec.unit_weight_ct) > 0 ? spec.unit_weight_ct : '待补充', clarity: spec.clarity || '—', enabled: Boolean(product.enabled && sku.enabled) }
      })
    }
  },
  created() { this.load(); this.loadOptions() },
  methods: {
    async loadOptions() {
      try {
        const data = await Promise.all([diamondGet('categories'), diamondGet('shapes'), diamondGet('colors')])
        this.categories = data[0].data
        this.shapes = data[1].data
        this.colors = data[2].data
      } catch (error) { this.$message.error('筛选选项加载失败，请刷新重试') }
    },
    async load() {
      const requestId = ++this.requestId
      this.loading = true
      this.loadError = ''
      try {
        const params = { category: this.category, page: this.page }
        Object.keys(this.filters).forEach(key => { if (this.filters[key] !== '') params[key] = this.filters[key] })
        const result = (await diamondGet('loose-configurations', params)).data
        if (requestId !== this.requestId) return
        this.skus = result.data
        this.total = result.total
        if (this.page > result.last_page) { this.page = result.last_page; return this.load() }
      } catch (error) {
        if (requestId !== this.requestId) return
        this.skus = []
        this.total = 0
        this.loadError = '散货列表加载失败，请确认 API 与后台已同步更新后重试。' + (error.message || '')
      } finally { if (requestId === this.requestId) this.loading = false }
    },
    search() { this.page = 1; this.load() },
    reset() { this.filters = emptyFilters(); this.search() },
    changeCategory() { this.filters.color = ''; this.search() },
    changePage(page) { this.page = page; this.load() },
    async edit(product) {
      try {
        const detail = product ? (await diamondGet('products/' + product.id)).data : null
        this.product = detail ? JSON.parse(JSON.stringify(detail)) : null
      } catch (error) { this.$message.error('规格详情加载失败，请重试'); return }
      this.enabled = this.product ? this.product.enabled : true
      this.visible = true
      this.$nextTick(() => {
        try {
          const skus = this.product ? this.product.skus : []
          skus.forEach(sku => { sku.original_stock = sku.stock; sku.price = Number(sku.price) })
          this.$refs.editor.open(skus)
        } catch (error) { this.$message.error(error.message); this.visible = false }
      })
    },
    async save() {
      this.saving = true
      try {
        const category = this.categories.find(item => item.code === this.category)
        if (!category) throw new Error('分类未加载，请刷新后重试')
        const payload = { product_type: 'loose', categories: [category.id], enabled: this.enabled, skus: this.$refs.editor.value() }
        if (this.product) Object.assign(payload, { id: this.product.id, name: this.product.name, goods_no: this.product.goods_no, pics: this.product.pics, description: this.product.description, commission_rate: this.product.commission_rate })
        await diamondPost('products', payload)
        this.visible = false
        this.$message.success('配货配置已保存')
        await this.load()
      } catch (error) { this.$message.error(error.message || '保存失败') } finally { this.saving = false }
    }
  }
}
</script>
<style scoped>
.filters { margin-top: 12px; }
.filters .el-select { width: 140px; }
.actions { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
.pagination { margin-top: 20px; text-align: right; }
</style>
