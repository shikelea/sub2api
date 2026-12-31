import {describe,it,expect} from 'vitest'
import {matrixRows,monitorRows,tone} from './modelHealth'
import type {UserMonitorView} from '@/api/channelMonitor'
import type {MonitorMatrixRow} from '@/api/channelMonitorV2'

describe('model channel data',()=>{
  it('keeps secondary models separate from the primary history',()=>{
    const [main,extra]=monitorRows([{
      name:'one',provider:'openai',primary_model:'chat',primary_status:'operational',availability_7d:99,
      extra_models:[{model:'chat-lite',status:'failed',latency_ms:null}],
      timeline:[{checked_at:'2026-01-02',status:'operational'},{checked_at:'2026-01-01',status:'degraded'}],
    } as UserMonitorView])
    expect(main.percent).toBe(99)
    expect(main.points.map(p=>p.state)).toEqual(['degraded','operational'])
    expect(extra).toMatchObject({model:'chat-lite',points:[],percent:null,state:'failed'})
  })
  it('converts v2 error ratios and preserves missing samples',()=>{
    const sample={group_name:'channel',model:'chat',health:{overall:'warning'},metrics:{request_count:100,error_rate:0.01,ttft:{p50_ms:250}}} as MonitorMatrixRow
    expect(matrixRows([sample])[0]).toMatchObject({percent:1,latency:250})
    sample.metrics.request_count=0
    expect(matrixRows([sample])[0].percent).toBeNull()
    expect(tone('unknown')).toBe('unknown')
  })
})
