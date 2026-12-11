import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf, deleteInterviewReport, scoreAnswer } from "../services/interview.api"
import { useContext, useEffect, useState } from "react"
import { InterviewContext } from "../interview.context"
import { useToast } from "../../../components/Toast"

export const useInterview = () => {
    const context = useContext(InterviewContext)
    const toastContext = useToast()
    const toast = toastContext?.toast || (() => {})

    if (!context) throw new Error("useInterview must be used within an InterviewProvider")

    const { loading, setLoading, report, setReport, reports, setReports } = context
    const [pdfLoading, setPdfLoading] = useState(false)

    // get interviewId safely from URL without useParams crash
    const interviewId = typeof window !== 'undefined'
        ? window.location.pathname.split('/interview/')[1] || null
        : null

    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            setReport(response.interviewReport)
            toast('Interview plan generated!', 'success')
            return response.interviewReport
        } catch (error) {
            toast(error?.response?.data?.message || 'Failed to generate report', 'error')
            return null
        } finally {
            setLoading(false)
        }
    }

    const getReportById = async (id) => {
        setLoading(true)
        try {
            const response = await getInterviewReportById(id)
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (error) {
            toast('Could not load report', 'error')
            return null
        } finally {
            setLoading(false)
        }
    }

    const getReports = async () => {
        setLoading(true)
        try {
            const response = await getAllInterviewReports()
            setReports(response?.interviewReports || [])
            return response?.interviewReports || []
        } catch (error) {
            setReports([])
            toast('Could not load reports', 'error')
            return []
        } finally {
            setLoading(false)
        }
    }

    const getResumePdf = async (interviewReportId) => {
        setPdfLoading(true)
        try {
            const response = await generateResumePdf({ interviewReportId })
            const html2pdf = (await import('html2pdf.js')).default

            const container = document.createElement('div')
            container.innerHTML = response.html
            // Must be in the viewport for html2canvas to render — opacity:0 hides it visually
            container.style.position = 'absolute'
            container.style.top = '0'
            container.style.left = '0'
            container.style.width = '794px'   // A4 width in px at 96dpi
            container.style.opacity = '0'
            container.style.pointerEvents = 'none'
            container.style.zIndex = '-1'
            document.body.appendChild(container)

            await html2pdf()
                .set({
                    margin: [10, 15],
                    filename: `resume_${interviewReportId}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true, logging: false },
                    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                })
                .from(container)
                .save()

            document.body.removeChild(container)
            toast('Resume downloaded!', 'success')
        } catch (error) {
            console.error('Resume PDF error:', error)
            toast(error?.response?.data?.message || 'Failed to generate resume PDF', 'error')
        } finally {
            setPdfLoading(false)
        }
    }

    const deleteReport = async (id) => {
        try {
            await deleteInterviewReport(id)
            setReports(prev => prev.filter(r => r._id !== id))
            toast('Report deleted', 'success')
        } catch (error) {
            toast('Failed to delete report', 'error')
        }
    }

    const scoreInterviewAnswer = async (payload) => {
        try {
            const response = await scoreAnswer(payload)
            return response.result
        } catch (error) {
            toast('Failed to score answer', 'error')
            return null
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        } else {
            getReports()
        }
    }, [interviewId])

    return { loading, pdfLoading, report, reports, generateReport, getReportById, getReports, getResumePdf, deleteReport, scoreInterviewAnswer }
}
