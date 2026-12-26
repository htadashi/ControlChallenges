'use strict';

// Strip chart for time responses. Reusable by any level or model.
//
//   var trend = new TrendPlot({
//       timeWindow: 40,          // visible time span
//       timeLabel: 'Time [min]',
//       panels: [{               // stacked, sharing the time axis
//           title: 'Level [m]', min: 0, max: 2, ticks: [0,1,2],
//           series: [{key: 'level', label: 'level', color: '#2a78d6'},
//                    {key: 'setpoint', label: 'setpoint', color: '#52514e', dashed: true}],
//       }],
//   });
//   // Later series are drawn on top. A series can also have a line 'width'.
//   trend.sample(T, {level: 1.2, setpoint: 1.0});    // once per simulation step
//   trend.mark(T, 'feed +5');                        // optional, labels an event
//   trend.draw(ctx, x, y, width, height);            // (x,y) is the lower left corner

var TrendPlot = function(options)
{
    this.panels = options.panels;
    this.timeWindow = options.timeWindow || 40;
    this.timeLabel = options.timeLabel || 'Time';
    this.samples = [];
    this.marks = [];
}

TrendPlot.INK = '#0b0b0b';
TrendPlot.INK_MUTED = '#52514e';
TrendPlot.GRID = '#cfcfdf';

TrendPlot.prototype.sample = function(t, values)
{
    this.samples.push({t: t, values: values});
    // Keep one sample left of the window, so that the line reaches the edge.
    while(this.samples.length > 2 && this.samples[1].t < t - this.timeWindow) this.samples.shift();
}

// Vertical line through all panels, with a label at the bottom of the first one.
TrendPlot.prototype.mark = function(t, label)
{
    this.marks.push({t: t, label: label});
}

// Text in level coordinates, where the y-axis points up.
TrendPlot.text = function(ctx, str, x, y, size, align, color)
{
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size/20, -size/20);
    ctx.font = '20px Verdana';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, 0, 0);
    ctx.restore();
}

TrendPlot.textWidth = function(ctx, str, size)
{
    ctx.save();
    ctx.font = '20px Verdana';
    const width = ctx.measureText(str).width * size/20;
    ctx.restore();
    return width;
}

TrendPlot.prototype.draw = function(ctx, x, y, width, height)
{
    const fontSize = 0.19;
    const left = 0.5, bottom = 0.65, header = 0.4;
    const n = this.panels.length;
    const plotX = x + left, plotW = width - left;
    const plotH = (height - bottom - n * header) / n;

    const tNow = this.samples.length ? this.samples[this.samples.length-1].t : 0;
    const t0 = Math.max(0, tNow - this.timeWindow);
    const toX = t => plotX + plotW * (t - t0) / this.timeWindow;

    ctx.save();
    for(let i = 0; i < n; i++)
    {
        const panel = this.panels[i];
        const panelY = y + bottom + (n-1-i) * (plotH + header);
        const toY = v => panelY + plotH * (Math.max(panel.min, Math.min(panel.max, v)) - panel.min) / (panel.max - panel.min);

        for(const tick of panel.ticks)
        {
            ctx.strokeStyle = TrendPlot.GRID;
            drawLine(ctx, plotX, toY(tick), plotX + plotW, toY(tick), 0.015);
            TrendPlot.text(ctx, '' + tick, plotX - 0.1, toY(tick), fontSize, 'right', TrendPlot.INK_MUTED);
        }

        // title, and a legend if there is more than one line
        const headerY = panelY + plotH + 0.2;
        TrendPlot.text(ctx, panel.title, plotX, headerY, fontSize, 'left', TrendPlot.INK);
        if(panel.series.length > 1)
        {
            let legendX = plotX + plotW;
            for(const series of panel.series.slice().reverse())
            {
                TrendPlot.text(ctx, series.label, legendX, headerY, fontSize, 'right', TrendPlot.INK_MUTED);
                legendX -= TrendPlot.textWidth(ctx, series.label, fontSize) + 0.1;
                this.setLineStyle(ctx, series);
                drawLine(ctx, legendX - 0.4, headerY, legendX, headerY, series.width || 0.035);
                ctx.setLineDash([]);
                legendX -= 0.65;
            }
        }

        for(const mark of this.marks)
        {
            if(mark.t < t0) continue;
            const markX = toX(mark.t);
            ctx.strokeStyle = TrendPlot.INK_MUTED;
            drawLine(ctx, markX, panelY, markX, panelY + plotH, 0.02);
            if(i > 0) continue;
            const fits = markX + 0.08 + TrendPlot.textWidth(ctx, mark.label, fontSize) < plotX + plotW;
            TrendPlot.text(ctx, mark.label, markX + (fits ? 0.08 : -0.08), panelY + 0.14, fontSize, fits ? 'left' : 'right', TrendPlot.INK);
        }

        ctx.save();
        ctx.beginPath();
        ctx.rect(plotX, panelY - 0.03, plotW, plotH + 0.06);
        ctx.clip();
        ctx.lineJoin = 'round';
        for(const series of panel.series)
        {
            this.setLineStyle(ctx, series);
            ctx.lineWidth = series.width || 0.035;
            ctx.beginPath();
            for(const s of this.samples) ctx.lineTo(toX(s.t), toY(s.values[series.key]));
            ctx.stroke();
        }
        ctx.restore();
    }

    const tickStep = this.timeWindow / 4;
    for(let t = Math.ceil(t0 / tickStep) * tickStep; t <= t0 + this.timeWindow; t += tickStep)
        TrendPlot.text(ctx, '' + round(t, 2), toX(t), y + bottom - 0.2, fontSize, 'center', TrendPlot.INK_MUTED);
    TrendPlot.text(ctx, this.timeLabel, plotX + plotW/2, y + 0.15, fontSize, 'center', TrendPlot.INK_MUTED);
    ctx.restore();
}

TrendPlot.prototype.setLineStyle = function(ctx, series)
{
    ctx.strokeStyle = series.color;
    ctx.setLineDash(series.dashed ? [0.1, 0.07] : []);
}
