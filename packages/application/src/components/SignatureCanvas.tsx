import { useEffect, useRef, useState } from 'react'

interface SignatureCanvasProps {
	value: string
	onChange: (signature: string) => void
	width?: number
	height?: number
}

export function SignatureCanvas({
	value,
	onChange,
	width = 600,
	height = 200,
}: SignatureCanvasProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const [isDrawing, setIsDrawing] = useState(false)

	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return
		const ctx = canvas.getContext('2d')
		if (!ctx) return

		ctx.clearRect(0, 0, width, height)
		if (value) {
			const img = new Image()
			img.onload = () => ctx.drawImage(img, 0, 0)
			img.src = value
		}
	}, [value, width, height])

	const getPos = (
		e: React.MouseEvent<HTMLCanvasElement>,
	): { x: number; y: number } => {
		const rect = canvasRef.current!.getBoundingClientRect()
		return { x: e.clientX - rect.left, y: e.clientY - rect.top }
	}

	const getTouchPos = (
		e: React.TouchEvent<HTMLCanvasElement>,
	): { x: number; y: number } => {
		const rect = canvasRef.current!.getBoundingClientRect()
		return {
			x: e.touches[0].clientX - rect.left,
			y: e.touches[0].clientY - rect.top,
		}
	}

	const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
		setIsDrawing(true)
		const ctx = canvasRef.current?.getContext('2d')
		if (!ctx) return
		const { x, y } = getPos(e)
		ctx.beginPath()
		ctx.moveTo(x, y)
	}

	const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
		if (!isDrawing) return
		const ctx = canvasRef.current?.getContext('2d')
		if (!ctx) return
		const { x, y } = getPos(e)
		ctx.lineTo(x, y)
		ctx.strokeStyle = '#000'
		ctx.lineWidth = 2
		ctx.lineCap = 'round'
		ctx.stroke()
	}

	const stopDrawing = () => {
		if (!isDrawing) return
		setIsDrawing(false)
		const canvas = canvasRef.current
		if (!canvas) return
		onChange(canvas.toDataURL('image/png'))
	}

	const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
		e.preventDefault()
		setIsDrawing(true)
		const ctx = canvasRef.current?.getContext('2d')
		if (!ctx) return
		const { x, y } = getTouchPos(e)
		ctx.beginPath()
		ctx.moveTo(x, y)
	}

	const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
		e.preventDefault()
		if (!isDrawing) return
		const ctx = canvasRef.current?.getContext('2d')
		if (!ctx) return
		const { x, y } = getTouchPos(e)
		ctx.lineTo(x, y)
		ctx.strokeStyle = '#000'
		ctx.lineWidth = 2
		ctx.lineCap = 'round'
		ctx.stroke()
	}

	const clearSignature = () => {
		const canvas = canvasRef.current
		if (!canvas) return
		const ctx = canvas.getContext('2d')
		if (!ctx) return
		ctx.clearRect(0, 0, width, height)
		onChange('')
	}

	return (
		<div className="flex flex-col gap-2">
			<canvas
				ref={canvasRef}
				width={width}
				height={height}
				onMouseDown={startDrawing}
				onMouseMove={draw}
				onMouseUp={stopDrawing}
				onMouseLeave={stopDrawing}
				onTouchStart={handleTouchStart}
				onTouchMove={handleTouchMove}
				onTouchEnd={stopDrawing}
				className="rounded-lg border-2 border-zinc-200 dark:border-zinc-700 cursor-crosshair touch-none bg-white dark:bg-zinc-900"
				style={{ maxWidth: '100%' }}
			/>
			<button
				type="button"
				onClick={clearSignature}
				className="self-start rounded-md bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-600"
			>
				Clear Signature
			</button>
		</div>
	)
}
