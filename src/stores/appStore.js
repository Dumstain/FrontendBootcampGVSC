import { reactive, computed, ref } from 'vue'
import { supabase } from '../lib/supabaseClient'

const state = reactive({
  tags: [],
  tasks: [],
  assets: [],
  profile: null,
  resources: [],
  calibrations: [],
  toast: {
    message: '',
    type: 'info', // success, error, info
    visible: false
  }
})

const userId = ref(null)

export function useAppStore() {
  const loadInitialData = async (uid) => {
    userId.value = uid

    // 1. Fetch user profile
    const { data: profile, error: profileErr } = await supabase
      .from('users')
      .select('*')
      .eq('id', uid)
      .maybeSingle()

    if (!profileErr && profile) {
      state.profile = profile
    } else if (!profile) {
      const { data: userDetails } = await supabase.auth.getUser()
      if (userDetails?.user) {
        const { data: newProfile } = await supabase
          .from('users')
          .insert({ id: uid, email: userDetails.user.email, user_state: 'pending' })
          .select()
          .maybeSingle()
        if (newProfile) state.profile = newProfile
      }
    }

    // 2. Fetch tasks
    const { data: taskData, error: taskErr } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', uid)
      .order('id', { ascending: true })

    if (!taskErr && taskData) state.tasks = taskData

    // 3. Fetch tags
    const { data: tagData, error: tagErr } = await supabase
      .from('tags')
      .select('*')
      .eq('user_id', uid)

    if (!tagErr && tagData) {
      state.tags = tagData.map(t => ({
        id: t.id,
        name: t.name,
        challengeId: t.challenge_id,
        userId: t.user_id
      }))
    }

    // 4. Fetch resources
    const { data: resData, error: resErr } = await supabase
      .from('resources')
      .select('*')
      .eq('user_id', uid)
    
    if (!resErr && resData) state.resources = resData

    // 5. Fetch flow calibrations
    const { data: calibData, error: calibErr } = await supabase
      .from('flow_calibrations')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: true })
    
    if (!calibErr && calibData) state.calibrations = calibData

    // 6. Fetch assets from storage
    const { data: files, error: storageErr } = await supabase.storage
      .from('assets')
      .list(uid)

    if (!storageErr && files) {
      state.assets = []
      for (const file of files) {
        if (file.name === '.emptyFolderPlaceholder') continue
        
        const { data: signedData } = await supabase.storage
          .from('assets')
          .createSignedUrl(`${uid}/${file.name}`, 60 * 60)

        if (signedData) {
          state.assets.push({
            name: file.name,
            url: signedData.signedUrl,
            type: 'image/'
          })
        }
      }
    }
  }

  const clearData = () => {
    userId.value = null
    state.tags = []
    state.tasks = []
    state.assets = []
    state.resources = []
    state.calibrations = []
    state.profile = null
  }

  const addTag = async (name, challengeId = 'ch1') => {
    if (!userId.value) return
    const { data, error } = await supabase
      .from('tags')
      .insert({ name, challenge_id: challengeId, user_id: userId.value })
      .select()

    if (!error && data && data[0]) {
      state.tags.push({
        id: data[0].id,
        name: data[0].name,
        challengeId: data[0].challenge_id,
        userId: data[0].user_id
      })
    } else {
      console.error('Error inserting tag:', error)
    }
  }

  const removeTag = async (index) => {
    const tag = state.tags[index]
    if (!tag || !tag.id) return

    state.tags.splice(index, 1)

    const { error } = await supabase
      .from('tags')
      .delete()
      .eq('id', tag.id)

    if (error) {
      // Rollback
      state.tags.splice(index, 0, tag)
      console.error('Error removing tag:', error)
    }
  }

  const tagFrequencies = computed(() => {
    const freq = {}
    state.tags.forEach(t => {
      freq[t.name] = (freq[t.name] || 0) + 1
    })
    return freq
  })

  const uniqueTags = computed(() => {
    return Object.entries(tagFrequencies.value).map(([name, count]) => ({
      id: name,
      count,
      group: Math.ceil(count / 3)
    }))
  })

  const tagLinks = computed(() => {
    const links = []
    const seen = new Set()
    const challengeMap = {}

    state.tags.forEach(t => {
      const cid = t.challengeId || t.challenge_id || 'ch1'
      if (!challengeMap[cid]) challengeMap[cid] = new Set()
      challengeMap[cid].add(t.name)
    })

    Object.values(challengeMap).forEach(tagSet => {
      const arr = [...tagSet]
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const key = [arr[i], arr[j]].sort().join('--')
          if (!seen.has(key)) {
            seen.add(key)
            links.push({ source: arr[i], target: arr[j], value: 1 })
          }
        }
      }
    })

    return links
  })

  const notify = (message, type = 'success') => {
    state.toast = { message, type, visible: true }
    setTimeout(() => {
      if (state.toast.message === message) {
        state.toast.visible = false
      }
    }, 3500)
  }

  const clearToast = () => {
    state.toast.visible = false
  }

  const addTask = async (text, type, challengeId) => {
    if (!userId.value) return
    const { data, error } = await supabase
      .from('tasks')
      .insert({ user_id: userId.value, challenge_id: challengeId, text, type, done: false })
      .select()
    if (!error && data && data[0]) {
      state.tasks.push(data[0])
      notify('Tarea creada exitosamente')
    } else {
      notify('Error al crear la tarea', 'error')
    }
  }

  const removeTask = async (taskId) => {
    const index = state.tasks.findIndex(t => t.id === taskId)
    if (index === -1) return
    const task = state.tasks[index]
    state.tasks.splice(index, 1)
    const { error } = await supabase.from('tasks').delete().eq('id', taskId)
    if (error) {
      state.tasks.splice(index, 0, task)
      notify('Error al eliminar tarea', 'error')
    } else {
      notify('Tarea eliminada')
    }
  }

  const toggleTask = async (taskId) => {
    const task = state.tasks.find(t => t.id === taskId)
    if (!task) return

    task.done = !task.done

    const { error } = await supabase
      .from('tasks')
      .update({ done: task.done })
      .eq('id', taskId)

    if (error) {
      task.done = !task.done
      notify('Error al sincronizar tarea', 'error')
    }
  }

  const completedCount = computed(() => state.tasks.filter(t => t.done).length)
  const totalCount = computed(() => state.tasks.length)
  const progressPercent = computed(() =>
    totalCount.value === 0 ? 0 : Math.round((completedCount.value / totalCount.value) * 100)
  )

  const addAsset = async (file) => {
    if (!userId.value) return

    const filePath = `${userId.value}/${Date.now()}_${file.name}`

    const { error } = await supabase.storage
      .from('assets')
      .upload(filePath, file)

    if (error) {
      notify('Error al subir el archivo', 'error')
      return
    }

    const { data: signedData } = await supabase.storage
      .from('assets')
      .createSignedUrl(filePath, 60 * 60)

    if (signedData) {
      state.assets.push({
        name: file.name,
        path: filePath,
        url: signedData.signedUrl,
        type: file.type
      })
      notify('Archivo subido correctamente')
    }
  }

  const removeAsset = async (assetPath, index) => {
    if (!userId.value) return
    
    // In loadInitialData we didn't save path, but file.name was e.g. "1234_img.png"
    // So if assetPath is missing, the actual path in storage is userId + "/" + name
    const actualPath = assetPath || `${userId.value}/${state.assets[index].name}`
    const asset = state.assets[index]
    state.assets.splice(index, 1) // optimistic remove
    
    const { data, error } = await supabase.storage.from('assets').remove([actualPath])
    
    // Si error existe, o si data viene vacío (significa que no se borró en el backend)
    if (error || !data || data.length === 0) {
      state.assets.splice(index, 0, asset) // rollback
      notify('Error al eliminar archivo en la nube', 'error')
      console.error('Storage remove failed:', error, data, 'Path attempted:', actualPath)
    } else {
      notify('Archivo eliminado')
    }
  }

  const addResource = async (url, domain, title, challengeId) => {
    if (!userId.value) return
    const { data, error } = await supabase
      .from('resources')
      .insert({ user_id: userId.value, challenge_id: challengeId, url, domain, title })
      .select()
    if (!error && data && data[0]) {
      state.resources.push(data[0])
      notify('Referencia guardada')
    } else {
      notify('Error al guardar referencia', 'error')
    }
  }

  const removeResource = async (resId) => {
    const index = state.resources.findIndex(r => r.id === resId)
    if (index === -1) return
    const res = state.resources[index]
    state.resources.splice(index, 1)
    const { error } = await supabase.from('resources').delete().eq('id', resId)
    if (error) {
      state.resources.splice(index, 0, res)
      notify('Error al eliminar referencia', 'error')
    } else {
      notify('Referencia eliminada')
    }
  }

  const addCalibration = async (payload) => {
    if (!userId.value) return
    const { data, error } = await supabase
      .from('flow_calibrations')
      .insert({ ...payload, user_id: userId.value })
      .select()
    if (!error && data && data[0]) {
      state.calibrations.push(data[0])
      notify('Métricas registradas exitosamente')
    } else {
      notify('Error al registrar métricas', 'error')
    }
  }

  const updateProfileState = async (userState) => {
    if (!userId.value) return
    if (state.profile) {
      state.profile.user_state = userState
    }
    await supabase
      .from('users')
      .update({ user_state: userState })
      .eq('id', userId.value)
  }

  return {
    state,
    loadInitialData,
    clearData,
    addTag,
    removeTag,
    tagFrequencies,
    uniqueTags,
    tagLinks,
    addTask,
    removeTask,
    toggleTask,
    completedCount,
    totalCount,
    progressPercent,
    addAsset,
    removeAsset,
    addResource,
    removeResource,
    addCalibration,
    updateProfileState,
    notify,
    clearToast
  }
}
