'use strict';
if (typeof Models === 'undefined') var Models = {};

Models.TankLevel = function(params)
{
    var nVars = Object.keys(this.vars).length;
    for(var i = 0; i < nVars; i++)
    {
        var key = Object.keys(this.vars)[i];
        this[key] = (typeof params[key] == 'undefined')?this.vars[key]:params[key];
    }
}

Models.TankLevel.prototype.vars =
{
    T: 0,
    level: 0.25,
    targetLevel: 0.7,
    pump: 0,
    pump_cmd: 0,
    holdTimer: 0,
    maxInflow: 0.03,
    baseOutflow: 0.014,
    disturbanceAmplitude: 0.004,
    disturbanceFrequency: 0.05,
    pumpResponse: 1.8,
};

Models.TankLevel.prototype.simulate = function(dt, controlFunc)
{
    var input = controlFunc({
        level: this.level,
        targetLevel: this.targetLevel,
        holdTimer: this.holdTimer,
        T: this.T,
    });

    if(typeof input != 'number')
        throw "Error: The controlFunction must return a number.";

    this.pump_cmd = Math.max(0, Math.min(1, input));

    integrationStep(this, ['level', 'pump'], dt);
    this.level = Math.max(0, Math.min(1, this.level));

    if(Math.abs(this.level - this.targetLevel) <= this.targetLevel * 0.02)
        this.holdTimer += dt;
    else
        this.holdTimer = 0;
}

Models.TankLevel.prototype.ode = function(x)
{
    var level = x[0];
    var pump = x[1];
    var disturbance = this.disturbanceAmplitude * Math.sin(this.disturbanceFrequency * 2 * Math.PI * this.T);
    var outflow = this.baseOutflow + disturbance + 0.004 * Math.sqrt(Math.max(level, 0));
    return [
        this.maxInflow * pump - outflow,
        this.pumpResponse * (this.pump_cmd - pump)
    ];
}

Models.TankLevel.prototype.draw = function(ctx, canvas)
{
    ctx.save();

    // tank
    var tankX = -1.8;
    var tankY = -1.6;
    var tankW = 1.6;
    var tankH = 3.2;

    // target band (±2%)
    var bandHalf = this.targetLevel * 0.02;
    var yLow = tankY + tankH * (this.targetLevel - bandHalf);
    var yHigh = tankY + tankH * (this.targetLevel + bandHalf);
    ctx.fillStyle = 'rgba(255,0,255,0.20)';
    ctx.fillRect(tankX, yLow, tankW, yHigh - yLow);

    // water fill
    ctx.fillStyle = 'rgba(30, 144, 255, 0.85)';
    ctx.fillRect(tankX, tankY, tankW, tankH * this.level);

    // tank border
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 0.05;
    ctx.strokeRect(tankX, tankY, tankW, tankH);

    // inlet pipe and pump arrow
    ctx.strokeStyle = '#444';
    drawLine(ctx, tankX - 1.1, tankY + tankH + 0.2, tankX + 0.2, tankY + tankH + 0.2, 0.08);
    drawLine(ctx, tankX + 0.2, tankY + tankH + 0.2, tankX + 0.2, tankY + tankH - 0.1, 0.08);
    ctx.strokeStyle = '#ff0000';
    var inflowLen = 0.8 * this.pump;
    drawLine(ctx, tankX - 0.95, tankY + tankH + 0.2, tankX - 0.95 + inflowLen, tankY + tankH + 0.2, 0.05);

    // outlet
    ctx.strokeStyle = '#444';
    drawLine(ctx, tankX + tankW, tankY + 0.3, tankX + tankW + 1.2, tankY + 0.3, 0.08);

    // text
    ctx.save();
    ctx.scale(0.03, -0.03);
    ctx.fillStyle = '#000';
    ctx.font = '24px Verdana';
    ctx.fillText('Target ±2%', -95, -15 - (this.targetLevel * 106));
    ctx.fillText('Pump', -120, -145);
    ctx.fillText('Disturbance outflow', 5, 25);
    ctx.restore();

    ctx.restore();
}

Models.TankLevel.prototype.infoText = function()
{
    return  'tank.level       = ' + round(this.level,4)
        + '\ntank.targetLevel = ' + round(this.targetLevel,4)
        + '\ntank.pump        = ' + round(this.pump,4)
        + '\ntank.holdTimer   = ' + round(this.holdTimer,2)
        + '\ntank.T           = ' + round(this.T,2);
}
