import * as store from './store.js'
import * as editorView from './editor-view.js'
import * as editorController from './editor-controller.js'
import * as notesController from './notes-controller.js'
import * as notesTransferController from './notes-transfer-controller.js'
import * as toast from './toast.js'
import * as networkStatus from './network-status.js'
import * as swStatus from './sw-status.js'
import * as install from './install.js'

editorView.initColorPicker()
install.init(() => toast.show('📲 ¡App instalada!'))
notesController.init({ openEditor: editorController.open })
editorController.init({
  renderNotes: notesController.render,
  deleteNote: notesController.delete,
  commit: notesController.commit
})
toast.onUndo(notesController.undo)
notesTransferController.init({
  render: notesController.render,
  notify: toast.show
})
notesController.render()
notesController.commit(store.persist())
networkStatus.init()
swStatus.init()
