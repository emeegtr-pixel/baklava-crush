// ============================================================================
//  world-art.cs — dunya fonu turetme cekirdegi (piksel bazli)
// ----------------------------------------------------------------------------
//  Amac: mevcut boyali sahnelerden (world-01..04) yeni dunya fonlari turetmek.
//  Kolon/ton dondurme GDI+ ColorMatrix ile yapilamadi (satir-vektor karisikligi
//  yuzunden goruntu siyaha cokuyordu); bu yuzden dogrudan piksel islemi.
//
//  Adimlar
//    1) Kismi ton dondurme (Rec.601 ekseni)  -> hueMix ile kaynak renk korunur
//    2) Doygunluk + parlaklik
//    3) Dikey atmosfer gradyani (dunyanin gokyuzu/zemin rengi)
//    4) Radyal vinyet (derinlik)
//    5) JPEG q86
// ============================================================================
using System;
using System.Drawing;
using System.Drawing.Imaging;

public static class WorldArt
{
    public static void Derive(
        string srcPath, string outPath,
        double hueDeg, double sat, double bright, double hueMix,
        int skyR, int skyG, int skyB,
        int grR, int grG, int grB,
        double strength, int quality)
    {
        using (var src = new Bitmap(srcPath))
        {
            int W = src.Width, H = src.Height;
            using (var dst = new Bitmap(W, H, PixelFormat.Format32bppArgb))
            {
                var rect = new Rectangle(0, 0, W, H);
                var sd = src.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                var dd = dst.LockBits(rect, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                try
                {
                    int bytes = Math.Abs(sd.Stride);
                    byte[] buf = new byte[bytes * H];
                    System.Runtime.InteropServices.Marshal.Copy(sd.Scan0, buf, 0, buf.Length);

                    double th = hueDeg * Math.PI / 180.0;
                    double c = Math.Cos(th), s = Math.Sin(th);
                    double[,] M = new double[3, 3];
                    M[0, 0] = 0.213 + c * 0.787 - s * 0.213;
                    M[0, 1] = 0.715 - c * 0.715 - s * 0.715;
                    M[0, 2] = 0.072 - c * 0.072 + s * 0.928;
                    M[1, 0] = 0.213 - c * 0.213 + s * 0.143;
                    M[1, 1] = 0.715 + c * 0.285 + s * 0.140;
                    M[1, 2] = 0.072 - c * 0.072 - s * 0.283;
                    M[2, 0] = 0.213 - c * 0.213 - s * 0.787;
                    M[2, 1] = 0.715 - c * 0.715 + s * 0.715;
                    M[2, 2] = 0.072 + c * 0.928 + s * 0.072;

                    double cx = W * 0.5, cy = H * 0.46;
                    double maxR = Math.Sqrt(cx * cx + cy * cy);

                    double aSky = strength;
                    double aSky2 = strength * 0.50;
                    double aGr = strength * 0.78;

                    for (int y = 0; y < H; y++)
                    {
                        double ty = (double)y / (H - 1);
                        double ar, ag, ab;
                        if (ty <= 0.28)
                        {
                            double t = ty / 0.28;
                            double a = Lerp(aSky, aSky2, t);
                            ar = a * skyR; ag = a * skyG; ab = a * skyB;
                        }
                        else if (ty <= 0.60)
                        {
                            double t = (ty - 0.28) / 0.32;
                            double a = Lerp(aSky2, 0, t);
                            ar = a * skyR; ag = a * skyG; ab = a * skyB;
                        }
                        else
                        {
                            double t = (ty - 0.60) / 0.40;
                            double a = Lerp(0, aGr, t);
                            ar = a * grR; ag = a * grG; ab = a * grB;
                        }

                        int rowStart = y * sd.Stride;
                        for (int x = 0; x < W; x++)
                        {
                            int i = rowStart + x * 4;
                            double r = buf[i + 2], g = buf[i + 1], b = buf[i];

                            // 1) kismi ton dondurme
                            double tr = r * M[0, 0] + g * M[0, 1] + b * M[0, 2];
                            double tg = r * M[1, 0] + g * M[1, 1] + b * M[1, 2];
                            double tb = r * M[2, 0] + g * M[2, 1] + b * M[2, 2];
                            double nr = r + (tr - r) * hueMix;
                            double ng = g + (tg - g) * hueMix;
                            double nb = b + (tb - b) * hueMix;

                            // 2) doygunluk
                            double gray = 0.299 * nr + 0.587 * ng + 0.114 * nb;
                            nr = gray + (nr - gray) * sat;
                            ng = gray + (ng - gray) * sat;
                            nb = gray + (nb - gray) * sat;

                            // 3) parlaklik
                            double k = bright;
                            nr = nr * k; ng = ng * k; nb = nb * k;

                            // 4) atmosfer ortusu
                            nr = nr * (1 - aSky) + ar;
                            ng = ng * (1 - aSky) + ag;
                            nb = nb * (1 - aSky) + ab;

                            // 5) vinyet
                            double dx = (x - cx) / maxR, dy = (y - cy) / maxR;
                            double d = Math.Sqrt(dx * dx + dy * dy);
                            double v = Clamp((d - 0.62) / 0.55, 0.0, 1.0) * 0.28;
                            nr = nr * (1 - v) + 43 * v;
                            ng = ng * (1 - v) + 33 * v;
                            nb = nb * (1 - v) + 19 * v;

                            buf[i] = B(nb);
                            buf[i + 1] = B(ng);
                            buf[i + 2] = B(nr);
                            buf[i + 3] = 255;
                        }
                    }

                    System.Runtime.InteropServices.Marshal.Copy(buf, 0, dd.Scan0, buf.Length);
                }
                finally
                {
                    src.UnlockBits(sd);
                    dst.UnlockBits(dd);
                }

                SaveJpeg(dst, outPath, quality);
            }
        }
    }

    static double Lerp(double a, double b, double t) { return a + (b - a) * t; }
    static double Clamp(double v, double lo, double hi) { return v < lo ? lo : (v > hi ? hi : v); }
    static byte B(double v) { int n = (int)Math.Round(v); return (byte)(n < 0 ? 0 : (n > 255 ? 255 : n)); }

    static void SaveJpeg(Bitmap bmp, string path, int quality)
    {
        ImageCodecInfo codec = null;
        foreach (var ci in ImageCodecInfo.GetImageEncoders())
            if (ci.MimeType == "image/jpeg") { codec = ci; break; }
        if (codec == null) throw new Exception("JPEG codec bulunamadi");

        using (var ep = new EncoderParameters(1))
        {
            ep.Param[0] = new EncoderParameter(Encoder.Quality, (long)quality);
            bmp.Save(path, codec, ep);
        }
    }
}
