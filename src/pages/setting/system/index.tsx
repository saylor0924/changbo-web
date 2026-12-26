import React, { useState, useEffect, useCallback } from "react"
import { PageContainer } from "@ant-design/pro-components"
import { Divider, InputNumber, Select, Switch } from "antd"
import { Card, Form, Input, Button, message, Upload } from "antd"
import { LoadingOutlined, PlusOutlined } from "@ant-design/icons"
import type { RcFile } from "antd/es/upload"
import Services from "@/pages/setting/services"
import { SYSTEM_CONFIG } from "@/constants"

const maxLogoBytes = 2 * 1024 * 1024

type SystemSettingValues = Omit<API_PostSystemConfig.Config, "email_config"> & {
  email_config: Omit<API_PostSystemConfig.EmailConfig, "port"> & {
    port?: number | null
  }
}

const SystemSetting: React.FC = () => {
  const [form] = Form.useForm<SystemSettingValues>()
  const [loading, setLoading] = useState(false)
  const [imageUrl, setImageUrl] = useState<string>()

  const getSystemConfig = useCallback(async () => {
    const res = await Services.api.postSystemConfig({})
    if (res) {
      setImageUrl(res.res.system_logo)
      form.setFieldsValue({
        ...res.res,
        email_config: { ...res.res.email_config, port: res.res.email_config.port || undefined },
      })
    }
  }, [form])

  useEffect(() => {
    getSystemConfig()
  }, [getSystemConfig])

  const onFinish = async (values: SystemSettingValues) => {
    const config: API_PostSystemConfig.Config = {
      ...values,
      email_config: { ...values.email_config, port: values.email_config.port ?? 0 },
    }
    const res = await Services.api.postSystemConfigSave(config)
    localStorage.setItem(SYSTEM_CONFIG, JSON.stringify(res.res))
    window.location.reload()
  }

  const readLogo = (file: RcFile) => {
    if (file.type !== "image/png") {
      message.error("请选择 PNG 图片")
      return Upload.LIST_IGNORE
    }
    if (file.size >= maxLogoBytes) {
      message.error("图片大小必须小于 2 MB")
      return Upload.LIST_IGNORE
    }

    setLoading(true)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result)
        form.setFieldsValue({ system_logo: reader.result })
      }
    }
    reader.onerror = () => {
      message.error("读取图片失败，请重新选择")
    }
    reader.onloadend = () => setLoading(false)
    reader.readAsDataURL(file)

    // Logo 在保存设置时随 JSON 提交，选择文件时只在本地读取
    return Upload.LIST_IGNORE
  }

  const uploadButton = (
    <div>
      {loading ? <LoadingOutlined /> : <PlusOutlined />}
      <div style={{ marginTop: 8 }}>Upload</div>
    </div>
  )
  return (
    <PageContainer>
      <Form form={form} layout="horizontal" onFinish={onFinish}>
        <Card title="系统设置">
          <Form.Item
            labelCol={{ span: 6 }}
            label="系统名称"
            name="system_name"
            rules={[{ required: true, message: "请输入系统名称" }]}
            style={{ maxWidth: 600 }}
          >
            <Input placeholder="请输入系统名称" />
          </Form.Item>
          <Form.Item
            labelCol={{ span: 6 }}
            label="系统Logo"
            name="system_logo"
            rules={[{ required: true, message: "请上传logo" }]}
            style={{ maxWidth: 600 }}
          >
            <Upload
              listType="picture-card"
              className="avatar-uploader"
              showUploadList={false}
              beforeUpload={readLogo}
              disabled={loading}
            >
              {imageUrl ? (
                <img src={imageUrl} alt="avatar" style={{ width: "100%" }} />
              ) : (
                uploadButton
              )}
            </Upload>
          </Form.Item>
          <Divider dashed={true} />
          <Form.Item
            labelCol={{ span: 6 }}
            label="数据采集频率"
            name="dots_per_second"
            rules={[{ required: true, message: "请选择数据采集频率" }]}
            style={{ maxWidth: 600 }}
          >
            <Select
              defaultValue={1}
              options={[
                { label: "每秒1次", value: 1 },
                { label: "每秒5次", value: 5 },
                { label: "每秒10次", value: 10 },
              ]}
            />
          </Form.Item>
          <Form.Item
            labelCol={{ span: 6 }}
            label="页面刷新频率"
            name="refresh_interval"
            rules={[{ required: true, message: "请选择数据采集频率" }]}
            style={{ maxWidth: 600 }}
          >
            <Select
              defaultValue={3000}
              options={[
                { label: "500毫秒/次", value: 500 },
                { label: "1秒/次", value: 1000 },
                { label: "3秒/次", value: 3000 },
                { label: "5秒/次", value: 5000 },
                { label: "10秒/次", value: 10000 },
              ]}
            />
          </Form.Item>
          <Divider dashed={true} />
          <Form.Item
            labelCol={{ span: 6 }}
            label="邮件服务器"
            name={["email_config", "host"]}
            style={{ maxWidth: 600 }}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (getFieldValue(["email_config", "is_send"]) && !value) {
                    return Promise.reject(new Error("开启邮件发送必须填写邮件服务器"))
                  }
                  return Promise.resolve()
                },
              }),
            ]}
          >
            <Input placeholder="例如：smtp.qq.com" />
          </Form.Item>
          <Form.Item
            labelCol={{ span: 6 }}
            label="邮件服务器端口"
            name={["email_config", "port"]}
            style={{ maxWidth: 600 }}
          >
            <InputNumber min={1} max={65535} precision={0} />
          </Form.Item>
          <Form.Item
            labelCol={{ span: 6 }}
            label="邮件服务器用户名"
            name={["email_config", "username"]}
            style={{ maxWidth: 600 }}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (getFieldValue(["email_config", "is_send"]) && !value) {
                    return Promise.reject(new Error("开启邮件发送必须填写用户名"))
                  }
                  return Promise.resolve()
                },
              }),
            ]}
          >
            <Input placeholder="邮箱地址" />
          </Form.Item>
          <Form.Item
            labelCol={{ span: 6 }}
            label="邮件服务器授权码"
            name={["email_config", "authorization_code"]}
            style={{ maxWidth: 600 }}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (getFieldValue(["email_config", "is_send"]) && !value) {
                    return Promise.reject(new Error("开启邮件发送必须填写授权码"))
                  }
                  return Promise.resolve()
                },
              }),
            ]}
          >
            <Input placeholder="邮箱授权码，非登录密码" />
          </Form.Item>
          <Form.Item
            labelCol={{ span: 6 }}
            label="是否发送邮件"
            name={["email_config", "is_send"]}
            style={{ maxWidth: 600 }}
            valuePropName="checked"
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (value) {
                    const emailConfig = getFieldValue("email_config")
                    if (
                      !emailConfig?.host ||
                      !emailConfig?.username ||
                      !emailConfig?.authorization_code
                    ) {
                      return Promise.reject(new Error("开启邮件发送前请先配置完整邮箱信息"))
                    }
                  }
                  return Promise.resolve()
                },
              }),
            ]}
          >
            <Switch />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" disabled={loading}>
              保存设置
            </Button>
          </Form.Item>
        </Card>
      </Form>
    </PageContainer>
  )
}

export default SystemSetting
