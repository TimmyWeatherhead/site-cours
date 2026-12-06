import { mountDevicePreview } from './devicePreview.ts'

const root = document.getElementById('preview')
if (root !== null) mountDevicePreview(root, import.meta.env.BASE_URL)
