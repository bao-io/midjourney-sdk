import { useContext, useEffect, useRef } from 'react'
import type { FormInstance } from 'antd'
import { Modal, Spin } from 'antd'
import { MjLoginForm, MjRemixForm } from '@/components/mj-form'
import Welcome from '@/components/welcome'
import { useMjStore } from '@/stores/mj'
import Footer from '@/components/footer'
import MsgItem from '@/components/msg-item'
import MjModal from '@/components/mj-modal'
import InpaintingEditor from '@/components/inpainting-editor'
import { MessageContent } from '@/content/message'
import { useHydrated } from '@/hooks'

export default function Home() {
  const [
    ins,
    mapping,
    openVaryRegion,
    openRemixModal,
    setOpenVaryRegion,
    setOpenRemixModal,
    varyRegionInfo,
    remixSubmitInfo,
    handleMsg,
  ] = useMjStore(state => [
    state.ins,
    state.mapping,
    state.openVaryRegion,
    state.openRemixModal,
    state.setOpenVaryRegion,
    state.setOpenRemixModal,
    state.varyRegionInfo,
    state.remixSubmitInfo,
    state.handleMsg,
  ])
  const ctx = useContext(MessageContent)
  const hy = useHydrated()
  const formRef = useRef<FormInstance>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)
  const mountedRef = useRef(false)
  const handleSubmit = (mask: string, prompt: string) => {
    if (ins && varyRegionInfo.varyRegionCustomId && mask && prompt) {
      ctx?.setJobLoading(true)
      ins.api.varyRegion(
        varyRegionInfo.varyRegionCustomId,
        prompt,
        mask,
        (type, msg) => handleMsg(type, msg, ctx?.handJobMsg),
      )
      setOpenVaryRegion(false)
    }
  }
  const lastId = Object.keys(mapping).at(-1)
  useEffect(() => {
    const container = scrollRef.current
    if (!container)
      return
    if (!mountedRef.current) {
      mountedRef.current = true
      container.addEventListener('scroll', () => {
        atBottomRef.current
          = container.scrollHeight - container.scrollTop - container.clientHeight <= 80
      })
      return
    }
    const atBottom = atBottomRef.current
    atBottomRef.current = true
    const el = container.querySelector<HTMLElement>('.is-last')
    el?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    if (!atBottom)
      atBottomRef.current = false
  }, [lastId, scrollRef])
  const lastKey = Object.keys(mapping).at(-1)
  return (
    <Spin
      size="large"
      spinning={ctx?.jobLoading}
      tip="job executing..."
      className="!max-h-none"
      wrapperClassName="h-full"
    >
      <div
        ref={scrollRef}
        className="pb-[10vh] bg-gray-950/80 text-white h-full w-full relative overflow-auto overscroll-none"
      >
        {hy && (
          <>
            <Welcome />
            {!ins?.initialize
              ? (
                <MjLoginForm />
                )
              : (
                <>
                  <div className="flex flex-col gap-4">
                    {Object.entries(mapping).map(([k, v]) => (
                      <div
                        key={k}
                        className={k === lastId ? 'is-last' : ''}
                      >
                        <MsgItem item={v} />
                      </div>
                    ))}
                  </div>
                  <Footer />
                </>
                )}
            <MjModal
              show={openVaryRegion}
              setOpen={setOpenVaryRegion}
              title="Vary（Region）"
              fullscreen
            >
              <InpaintingEditor submit={handleSubmit} />
            </MjModal>
            <Modal
              title="Remix Prompt"
              open={openRemixModal}
              destroyOnClose
              onCancel={() => setOpenRemixModal(false)}
              onOk={() => {
                formRef.current?.validateFields().then(({ prompt }) => {
                  ctx?.setJobLoading(true)
                  const components = remixSubmitInfo.components
                  components.at(0)!.components.at(0).value = prompt
                  ins?.api.remixSubmit(
                    remixSubmitInfo.id,
                    remixSubmitInfo.custom_id,
                    components,
                    (type, msg) => handleMsg(type, msg, ctx?.handJobMsg),
                  )
                  setOpenRemixModal(false)
                })
              }}
            >
              <MjRemixForm ref={formRef} />
            </Modal>
          </>
        )}
      </div>
    </Spin>
  )
}
