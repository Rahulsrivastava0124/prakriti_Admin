import React, { Suspense } from "react";
import { connect } from "react-redux";
import { Field, reduxForm } from "redux-form/immutable";
import ImageUploading from "react-images-uploading";
// import {extractPdfData} from "../../helpers/scanPdf";
// Import jsQR for QR code scanning
import jsQR from "jsqr";
import { gridSpacing } from "store/constant";
import extractPdfData from "../../helpers/scanPdf";
import {
  Box,
  TextField,
  Button,
  Grid,
  Link,
  TextareaAutosize,
  Stack,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  FormControlLabel,
  Checkbox,
  FormHelperText,
  ToggleButtonGroup,
  Typography,
  Collapse,
  ImageList,
  ImageListItem,
  InputAdornment,
  IconButton,
  Autocomplete,
  RadioGroup,
  Radio,
  Alert,
  Accordion,
  AccordionSummary,
  CircularProgress,
  Modal,
  Tooltip,
} from "@mui/material";
import {
  ContactPageSharp,
  Grid3x3,
  ThirtyFpsSelect,
  QrCodeScanner,
  Edit,
} from "@mui/icons-material";
import {
  calculateProductPrice,
  convertUnitToGram,
  displayAmount,
  isEmpty,
  calculateGST,
  validateNumber,
  validateInteger,
} from "src/helpers/helper";
import { bindActionCreators } from "redux";
import {
  purchasePreStore,
  purchaseStore,
  purchaseUpdate,
  purchaseNewInvoiceNumber,
  purchaseReturn,
  purchaseRawEdit,
  purchasePreStoreList,
  prePurchaseDelete,
  purchaseProductDelete,
} from "actions/superadmin/purchase.actions";
import { employeeList } from "actions/superadmin/employee.actions";
import { supplierList } from "actions/superadmin/supplier.actions";
import { productList } from "actions/superadmin/product.actions";
import { unitList } from "actions/superadmin/unit.actions";
import { checkCertificateNo } from "actions/superadmin/stocks.actions";
import { materialList } from "actions/superadmin/material.actions";
import { sizeListRaw } from "actions/superadmin/size.actions";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import { withSnackbar } from "notistack";
import LoadingButton from "@mui/lab/LoadingButton";
import withRouter from "src/helpers/withRouter";
import MainCard from "ui-component/cards/MainCard";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { Table, TableHead } from "@mui/material";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableFooter from "@mui/material/TableFooter";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import _ from "lodash";
import { RESET_PURCHASE } from "actionTypes/superadmin/purchase.types";
import { priceFormat, weightFormat, isSuperAdmin } from "../../helpers/helper";
import moment from "moment";
import { getRoleName, getUserDashboardRoute } from "src/helpers/helper";
import { RESET_SUB_CATEGORY_LIST } from "actionTypes/superadmin/subCategory.types";
import { RESET_PRODUCT_LIST } from "actionTypes/superadmin/product.types";
import { subCategoryList } from "actions/superadmin/subCategory.actions";
import { categoryList } from "actions/superadmin/category.actions";
import { parseNonNullablePickerDate } from "@mui/x-date-pickers/internals";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import { fontWeight, style, width } from "@mui/system";
import { returnSaleViewRaw } from "actions/superadmin/returnSale.actions";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { cartList } from "actions/superadmin/cart.actions";
import { formValues } from "redux-form";

// Add this debounce utility function at the top of the file
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

const isAcceptedPurchase = (formData) =>
  !!formData && formData.is_approved == 1;

const resolvePurchaseType = (source = {}, fallback = null) => {
  if (!source) {
    source = {};
  }

  let purchaseType =
    source.type ||
    source.purchase_type ||
    source.purchaseType ||
    (fallback &&
      (fallback.type || fallback.purchase_type || fallback.purchaseType));

  const products = source.products || (fallback && fallback.products) || [];

  if (!purchaseType && Array.isArray(products) && products.length > 0) {
    const firstProduct = products[0] || {};

    if (firstProduct.product_type) {
      purchaseType =
        firstProduct.product_type === "material" ? "material" : "product";
    } else if (firstProduct.material_id || firstProduct.material_name) {
      purchaseType = "material";
    }
  }

  if (purchaseType !== "material") {
    purchaseType = "product";
  }

  return purchaseType;
};

class PurchaseForm extends React.Component {
  constructor(props) {
    super(props);
    this.productFormRef = React.createRef();

    let formData = "formData" in this.props ? this.props.formData : null;
    const normalizedType = resolvePurchaseType(formData, formData);
    const normalizedFormData = formData
      ? {
          ...formData,
          type: normalizedType,
        }
      : null;
    console.log("formData : ", formData);
    this.state = {
      SubmitSave: false,
      formData: normalizedFormData,
      isCreateFrom: !normalizedFormData,
      isReturnForm: this.props.isReturnForm,
      supplierList: this.props.supplierList,
      productList: this.props.productList,
      productListLoading: false,
      prePurchaseItems: this.props.prePurchaseItems,
      workerList: this.props.workerList,
      unitList: this.props.unitList,
      categoryList: this.props.categoryList,
      subCategoryList: this.props.subCategoryList,
      materialList: this.props.materialList,
      sizeList: [],
      materials: [],
      selectedProductMaterial: null,
      product_type: "",
      productDialog: false,
      supplier_gst_no: "",
      current_image: [],
      formValues:
        normalizedFormData != null
          ? { ...normalizedFormData }
          : {
              supplier_id: "",
              invoice_number: "",
              invoice_date: moment().format("DD/MM/YYYY"),
              products: this.props.prePurchaseItems || [],
              notes: "",
              payment_mode: "cash",
              transaction_no: "",
              cheque_no: "",
              taxable_amount: "",
              tax_percentage: "",
              tax: "",
              cgst_tax: "",
              sgst_tax: "",
              igst_tax: "",
              total_amount: "",
              discount: "",
              total_payable: "",
              paid_amount: "",
              due_amount: "",
              due_date: "",
              total_sub_total: "",
              type: "product",
              advance_amount: 0,
              pay_from_advance: false,
            },
      formErrors: {
        supplier_id: false,
        invoice_number: false,
        invoice_date: false,
        notes: false,
        payment_mode: false,
        transaction_no: false,
        total_amount: false,
        tax_percentage: false,
        tax: false,
        discount: false,
        paid_amount: false,
        due_date: false,
      },
      productFormErrors: {
        material_id: false,
        product_id: false,
        certificate_no: false,
        size_id: false,
        worker_id: false,
        category_id: false,
        sub_category_id: false,
      },
      materialFormErrors: {
        weight: false,
        pakka_weight: false,
        quantity: false,
        material_id: false,
        purity_id: false,
        unit_id: false,
        rate: false,
      },
      deleteDialogOpen: false,
      deletingIndex: 0,
      submitting: false,
      deleteLoading: false,
      // restore any locally deleted ids from sessionStorage so optimistic
      // deletions survive a hot-reload/refresh until server confirms.
      locallyDeletedProductIds: (() => {
        try {
          const raw = window.sessionStorage.getItem("locallyDeletedProductIds");
          return raw ? JSON.parse(raw) : [];
        } catch (e) {
          return [];
        }
      })(),
      ...this.getDefaultProductFormData(),
      actionCalled: this.props.actionCalled,
      createSuccess: this.props.createSuccess,
      editSuccess: this.props.editSuccess,
      successMessage: this.props.successMessage,
      errorMessage: this.props.errorMessage,
      auth: this.props.auth,
      supplier_details: {
        name: "",
        mobile: "",
        gst: "",
        address: "",
        city: "",
        pincode: "",
      },
      return_products: [],
      returnDialogOpen: false,
      return_amount: 0,
      product_amount: 0,
      return_charge: 0,
      materialReturnDialog: false,
      actionProductIndex: 0,
      return_weight_error: false,
      return_qty_error: false,
      view_open: {},
      return_date: moment().format("MM/DD/YYYY"),
      change_default_material: true,
      payment_type: "advance",
      return_payment_mode: "cash",
      return_sale_data: null,
      qrScannerOpen: false,
      qrScanner: null,
      qrScannerError: null,
      scannedFields: {
        certificate_no: false,
      },
    };
    this.isSuperAdmin = isSuperAdmin();
    this.debouncedFetchData = _.debounce(this.fetchData, 500); // Debounce API calls with a 500ms delay
  }

  // Reset local component state related to the form when entering with
  // a new `formData` (or when mounting). This avoids stale values
  // persisting when navigating between edit pages.
  resetLocalFormState = (formData) => {
    const normalizedType = resolvePurchaseType(formData, formData);
    const normalizedFormData = formData
      ? {
          ...formData,
          type: normalizedType,
        }
      : null;

    const defaultFormValues = normalizedFormData != null
      ? { ...normalizedFormData }
      : {
          supplier_id: "",
          invoice_number: "",
          invoice_date: moment().format("DD/MM/YYYY"),
          products: this.props.prePurchaseItems || [],
          notes: "",
          payment_mode: "cash",
          transaction_no: "",
          cheque_no: "",
          taxable_amount: "",
          tax_percentage: "",
          tax: "",
          cgst_tax: "",
          sgst_tax: "",
          igst_tax: "",
          total_amount: "",
          discount: "",
          total_payable: "",
          paid_amount: "",
          due_amount: "",
          due_date: "",
          total_sub_total: "",
          type: "product",
          advance_amount: 0,
          pay_from_advance: false,
        };

    const defaults = this.getDefaultProductFormData();

    // Only reset form-specific pieces; keep lists fetched from props intact.
    this.setState({
      formData: normalizedFormData,
      isCreateFrom: !normalizedFormData,
      formValues: defaultFormValues,
      productFormValues: defaults.productFormValues,
      productFormErrors: defaults.productFormErrors,
      materialFormErrors: defaults.materialFormErrors,
      deleteDialogOpen: false,
      deletingIndex: 0,
      submitting: false,
      deleteLoading: false,
      return_products: [],
      qrScannerOpen: false,
      qrScanner: null,
      qrScannerError: null,
      scannedFields: { certificate_no: false },
    });
  };

  resolvePurchaseType = (source = {}, fallback = null) => {
    return resolvePurchaseType(source, fallback);
  };

  // Shared by every productList call site so the Product Autocomplete can
  // show a spinner instead of a bare "No options" while the request is in flight.
  fetchProductList = (params) => {
    this.setState({ productListLoading: true });
    this.props.actions
      .productList(params)
      .finally(() => this.setState({ productListLoading: false }));
  };

  componentDidMount() {
    // Ensure local state is reset for the incoming props.formData on mount
    this.resetLocalFormState(this.props.formData);
    this.props.actions.purchasePreStoreList({ all: 1 });
    this.fetchProductList({ all: 1, purity_price: 1 });
    this.props.actions.categoryList({ all: 1 });
    this.props.actions.supplierList({ all: 1 });
    this.props.actions.employeeList({ all: 1, role_id: 10 });
    this.props.actions.unitList({ all: 1 });
    this.props.actions.materialList({ all: 1 });
    if (this.props.formData) {
      // initialize from props (resetLocalFormState already set formValues)
      this.initializeFormData();
    }

    this.getNewInvoiceNumber();
  }

  // Return a canonical deletion key for a product depending on its source
  getDeletedKey = (product) => {
    if (!product) return null;
    const id = product.pre_store_id || product.id || product.product_id || 0;
    if (product.source === "pre-store" || product.is_new_product) return `pre_${id}`;
    if (product.source === "edit" || (product.id && !product.is_new_product)) return `edit_${id}`;
    return `product_${id}`;
  };

  // Check whether a product (or id) is present in the locallyDeletedProductIds list.
  // The list may contain numeric ids or prefixed keys like 'edit_123' or 'pre_456'.
  isLocallyDeleted = (productOrId) => {
    const list = this.state.locallyDeletedProductIds || [];
    if (!productOrId) return false;
    // Accept either an object or a primitive id
    if (typeof productOrId === "object") {
      const p = productOrId || {};
      const ids = [p.id, p.pre_store_id, p.product_id].filter((x) => x !== undefined && x !== null && x !== 0);
      for (const id of ids) {
        if (list.includes(id)) return true;
        if (list.includes(`edit_${id}`)) return true;
        if (list.includes(`pre_${id}`)) return true;
        if (list.includes(`product_${id}`)) return true;
      }
      return false;
    }
    // primitive id
    const id = productOrId;
    if (list.includes(id)) return true;
    if (list.includes(`edit_${id}`)) return true;
    if (list.includes(`pre_${id}`)) return true;
    if (list.includes(`product_${id}`)) return true;
    return false;
  };

  componentWillUnmount() {
    // Stop and clear QR scanner if it exists
    if (this.state.qrScanner) {
      const scannerState = this.state.qrScanner;

      // Stop scanning loop
      scannerState.active = false;

      // Cancel animation frame if active
      if (scannerState.animationFrameId) {
        cancelAnimationFrame(scannerState.animationFrameId);
      }

      // Stop camera stream
      if (scannerState.stream) {
        scannerState.stream.getTracks().forEach((track) => track.stop());
      }

      // Clear video source
      if (scannerState.video && scannerState.video.srcObject) {
        scannerState.video.srcObject = null;
      }
    }
    // Reset purchase-related Redux state when unmounting so that
    // reopening the form with a different id doesn't retain old data.
    try {
      if (this.props && this.props.dispatch) {
        this.props.dispatch({ type: RESET_PURCHASE });
      }
    } catch (e) {
      console.error('Failed to dispatch RESET_PURCHASE on unmount', e);
    }
  }

  handleOpenQRScanner = () => {
    this.setState({ qrScannerOpen: true, qrScannerError: null }, () => {
      setTimeout(() => {
        const qrReaderElement = document.getElementById("qr-reader");
        if (qrReaderElement) {
          // Create video element for camera stream
          const video = document.createElement("video");
          video.setAttribute("playsinline", "true"); // Required for iOS
          video.style.width = "100%";
          video.style.height = "auto";

          // Create canvas for frame analysis
          const canvas = document.createElement("canvas");
          const canvasContext = canvas.getContext("2d", {
            willReadFrequently: true,
          });

          // Create and add scanning boundary
          const boundary = document.createElement("div");
          boundary.className = "qr-scanner-boundary";
          boundary.style.position = "absolute";
          boundary.style.top = "50%";
          boundary.style.left = "50%";
          boundary.style.transform = "translate(-50%, -50%)";
          boundary.style.width = "70%";
          boundary.style.height = "70%";
          boundary.style.border = "2px solid #2196f3";
          boundary.style.borderRadius = "8px";
          boundary.style.boxShadow = "0 0 0 5000px rgba(0, 0, 0, 0.3)";
          boundary.style.zIndex = "1";

          // Clear previous content and append video
          qrReaderElement.innerHTML = "";
          qrReaderElement.style.position = "relative";
          qrReaderElement.appendChild(video);
          qrReaderElement.appendChild(boundary);

          // Store references for cleanup
          const scannerState = {
            video,
            canvas,
            canvasContext,
            boundary,
            animationFrameId: null,
            stream: null,
            active: true,
            lastScanTime: 0,
            scanInterval: 100, // Adjusted for better performance
          };

          this.setState({ qrScanner: scannerState });

          // Check if BarcodeDetector is available (AI-based detection)
          const hasBarcodeDetector = "BarcodeDetector" in window;
          let barcodeDetector = null;

          try {
            if (hasBarcodeDetector) {
              barcodeDetector = new BarcodeDetector({
                formats: ["qr_code", "aztec", "data_matrix", "pdf417"],
              });
              console.log("Using AI-based BarcodeDetector API");
            } else {
              console.log(
                "BarcodeDetector API not available, using jsQR fallback",
              );
            }
          } catch (error) {
            console.error("Error initializing BarcodeDetector:", error);
            console.log(
              "BarcodeDetector API not available, using jsQR fallback",
            );
          }

          // Start camera stream
          navigator.mediaDevices
            .getUserMedia({
              video: { facingMode: "environment" },
              audio: false,
            })
            .then((stream) => {
              scannerState.stream = stream;
              video.srcObject = stream;
              video.play();

              // Set canvas size after video metadata is loaded
              video.onloadedmetadata = () => {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;

                // Calculate boundary dimensions for scanning
                const getBoundaryRect = () => {
                  const videoRect = video.getBoundingClientRect();
                  const boundaryRect = boundary.getBoundingClientRect();

                  // Calculate the boundary position relative to the video
                  const boundaryRatio = {
                    x: boundaryRect.width / videoRect.width,
                    y: boundaryRect.height / videoRect.height,
                    left:
                      (boundaryRect.left - videoRect.left) / videoRect.width,
                    top: (boundaryRect.top - videoRect.top) / videoRect.height,
                  };

                  // Calculate the boundary in canvas coordinates
                  return {
                    x: Math.floor(canvas.width * boundaryRatio.left),
                    y: Math.floor(canvas.height * boundaryRatio.top),
                    width: Math.floor(canvas.width * boundaryRatio.x),
                    height: Math.floor(canvas.height * boundaryRatio.y),
                  };
                };

                // Start scanning frames
                const scanQRCode = () => {
                  if (!scannerState.active) return;

                  const now = Date.now();
                  if (
                    now - scannerState.lastScanTime >=
                    scannerState.scanInterval
                  ) {
                    scannerState.lastScanTime = now;

                    // Draw current video frame to canvas
                    canvasContext.drawImage(
                      video,
                      0,
                      0,
                      canvas.width,
                      canvas.height,
                    );

                    // Get boundary rectangle for focused scanning
                    const boundaryRect = getBoundaryRect();

                    // Get image data only from the boundary area for faster processing
                    const imageData = canvasContext.getImageData(
                      boundaryRect.x,
                      boundaryRect.y,
                      boundaryRect.width,
                      boundaryRect.height,
                    );

                    // Use BarcodeDetector if available and working (AI-based, faster)
                    if (hasBarcodeDetector && barcodeDetector) {
                      try {
                        barcodeDetector
                          .detect(imageData)
                          .then((barcodes) => {
                            if (barcodes.length > 0) {
                              const decodedText = barcodes[0].rawValue;
                              console.log("AI Decoded QR Code:", decodedText);
                              this.handleQRCodeSuccess(decodedText);
                            }
                          })
                          .catch((err) => {
                            console.error("BarcodeDetector error:", err);
                            // If BarcodeDetector fails, fall back to jsQR for this frame
                            scanWithJsQR(imageData);
                          });
                      } catch (error) {
                        console.error("BarcodeDetector runtime error:", error);
                        // If BarcodeDetector throws an error, fall back to jsQR
                        scanWithJsQR(imageData);
                      }
                    } else {
                      // Fallback to jsQR
                      scanWithJsQR(imageData);
                    }
                  }

                  // Continue scanning
                  scannerState.animationFrameId =
                    requestAnimationFrame(scanQRCode);
                };

                // Helper function to scan with jsQR
                const scanWithJsQR = (imageData) => {
                  try {
                    const code = jsQR(
                      imageData.data,
                      imageData.width,
                      imageData.height,
                      { inversionAttempts: "dontInvert" }, // Faster processing
                    );

                    if (code) {
                      console.log("jsQR Decoded QR Code:", code.data);
                      this.handleQRCodeSuccess(code.data);
                    }
                  } catch (error) {
                    console.error("jsQR error:", error);
                  }
                };

                scanQRCode();
              };
            })
            .catch((err) => {
              console.error("Failed to access camera:", err);
              this.setState({
                qrScannerError:
                  "Failed to access camera. Please check permissions and try again.",
              });
            });
        } else {
          console.error("QR reader element not found in the DOM");
          this.setState({
            qrScannerOpen: false,
            qrScannerError:
              "QR scanner initialization failed. Please try again.",
          });
        }
      }, 300); // Delay to ensure DOM is rendered
    });
  };

  handleCloseQRScanner = () => {
    if (this.state.qrScanner) {
      const scannerState = this.state.qrScanner;

      // Stop scanning loop
      scannerState.active = false;

      // Cancel animation frame if active
      if (scannerState.animationFrameId) {
        cancelAnimationFrame(scannerState.animationFrameId);
      }

      // Stop camera stream
      if (scannerState.stream) {
        scannerState.stream.getTracks().forEach((track) => track.stop());
      }

      // Clear video source
      if (scannerState.video && scannerState.video.srcObject) {
        scannerState.video.srcObject = null;
      }

      // Clean up boundary element if it exists
      if (scannerState.boundary && scannerState.boundary.parentNode) {
        scannerState.boundary.parentNode.removeChild(scannerState.boundary);
      }

      this.setState({
        qrScannerOpen: false,
        qrScanner: null,
        qrScannerError: null,
      });
    } else {
      this.setState({ qrScannerOpen: false, qrScannerError: null });
    }
  };

  handleRetryQRScanner = () => {
    // Stop current scanner if it exists
    if (this.state.qrScanner) {
      const scannerState = this.state.qrScanner;

      // Stop scanning loop
      scannerState.active = false;

      // Cancel animation frame if active
      if (scannerState.animationFrameId) {
        cancelAnimationFrame(scannerState.animationFrameId);
      }

      // Stop camera stream
      if (scannerState.stream) {
        scannerState.stream.getTracks().forEach((track) => track.stop());
      }

      // Clear video source
      if (scannerState.video && scannerState.video.srcObject) {
        scannerState.video.srcObject = null;
      }

      // Clean up boundary element if it exists
      if (scannerState.boundary && scannerState.boundary.parentNode) {
        scannerState.boundary.parentNode.removeChild(scannerState.boundary);
      }

      // Reset error state and reinitialize scanner
      this.setState({ qrScannerError: null, qrScanner: null }, () => {
        // Reinitialize scanner - reuse the handleOpenQRScanner logic
        this.handleOpenQRScanner();
      });
    } else {
      // If no scanner exists, just initialize a new one
      this.handleOpenQRScanner();
    }
  };

  handleQRCodeSuccess = (decodedText) => {
    // // Update the invoice number with the scanned value
    // this.updateFormValues(decodedText, "invoice_number");
    this.updateProductFormValues(decodedText, "certificate_no");

    // Mark the field as scanned
    this.setState((prevState) => ({
      scannedFields: {
        ...prevState.scannedFields,
        certificate_no: true,
      },
    }));

    // Show success message using snackbar
    if (this.props.enqueueSnackbar) {
      this.props.enqueueSnackbar("QR code scanned successfully!", {
        variant: "success",
        autoHideDuration: 3000,
      });
    }

    // Close the scanner
    this.handleCloseQRScanner();
  };

  handleEditScannedField = (fieldName) => {
    this.setState((prevState) => ({
      scannedFields: {
        ...prevState.scannedFields,
        [fieldName]: false,
      },
    }));
  };

  getNewInvoiceNumber = async () => {
    let res = await purchaseNewInvoiceNumber();
    if (res.data.success) {
      this.updateFormValues(res.data.data.next_invoice, "invoice_number");
    }
  };

  loadProductsFromOnApprove = async () => {
    if (
      !isEmpty(this.props.query.get("purchase_on_approve")) &&
      this.props.query.get("purchase_on_approve") != 0
    ) {
      let res = await purchaseRawEdit(
        this.props.query.get("purchase_on_approve"),
      );
      if (res.data.success) {
        this.setState(
          {
            formValues: {
              ...this.state.formValues,
              products: res.data.data.products,
              paid_amount: res.data.data.paid_amount
                ? res.data.data.paid_amount
                : "",
              supplier_id: res.data.data.supplier_id,
            },
          },
          () => {
            this.handleCalculateMainPrice();
            setTimeout(() => {
              this.handleSupplierChange({
                target: { value: res.data.data.supplier_id },
              });
            }, 1000);
          },
        );
      }
    }
  };

  loadReturnSale = async () => {
    if (
      !isEmpty(this.props.query.get("return_sale")) &&
      this.props.query.get("return_sale") != 0
    ) {
      let res = await returnSaleViewRaw(this.props.query.get("return_sale"));
      if (res.data.success) {
        this.setState({
          return_sale_data: res.data.data,
          formValues: {
            ...this.state.formValues,
            paid_amount:
              res.data.data.return_amount_from_wallet > 0
                ? res.data.data.return_amount_from_wallet
                : this.state.formValues.paid_amount,
          },
        });
      }
    }
  };

  static getDerivedStateFromProps(props, state) {
    // helper to check whether a product (by edit id, product_id or pre_store_id)
    // has been locally deleted (supports prefixed keys in sessionStorage).
    const isLocallyDeleted = (p) => {
      const ld = state.locallyDeletedProductIds || [];
      if (!p) return false;
      const editKey = p.id ? `edit_${p.id}` : null;
      const prodKey = p.product_id ? `product_${p.product_id}` : null;
      const preKey = p.pre_store_id ? `pre_${p.pre_store_id}` : null;
      return (
        (editKey && ld.includes(editKey)) ||
        (prodKey && ld.includes(prodKey)) ||
        (preKey && ld.includes(preKey)) ||
        // fallback for legacy numeric ids
        (p.id && ld.includes(p.id)) ||
        (p.product_id && ld.includes(p.product_id)) ||
        (p.pre_store_id && ld.includes(p.pre_store_id))
      );
    };
    let update = {};

    if (props.supplierList !== state.supplierList) {
      update.supplierList = props.supplierList;
    }
    if (props.productList !== state.productList) {
      update.productList = props.productList;
    }
    if (props.prePurchaseItems !== state.prePurchaseItems) {
      update.prePurchaseItems = props.prePurchaseItems;
    }
    if (props.workerList !== state.workerList) {
      update.workerList = props.workerList;
    }
    if (props.unitList !== state.unitList) {
      update.unitList = props.unitList;
    }
    if (props.actionCalled !== state.actionCalled) {
      update.actionCalled = props.actionCalled;
    }
    if (props.createSuccess !== state.createSuccess) {
      update.createSuccess = props.createSuccess;
    }
    if (props.editSuccess !== state.editSuccess) {
      update.editSuccess = props.editSuccess;
    }
    if (props.successMessage !== state.successMessage) {
      update.successMessage = props.successMessage;
    }
    if (props.errorMessage !== state.errorMessage) {
      update.errorMessage = props.errorMessage;
    }
    if (props.auth !== state.auth) {
      update.auth = props.auth;
    }
    if (props.categoryList !== state.categoryList) {
      update.categoryList = props.categoryList;
    }
    if (props.subCategoryList !== state.subCategoryList) {
      update.subCategoryList = props.subCategoryList;
    }
    // Only treat incoming formData as changed when the purchase id differs
    // from the current state.formData. This avoids overwriting optimistic
    // state updates (like deletions) that temporarily modify state.formData
    // but are not yet reflected in props from Redux.
    const incomingFormId = props.formData && props.formData.id;
    const currentFormId = state.formData && state.formData.id;
    if (incomingFormId !== currentFormId) {
      const normalizedType = resolvePurchaseType(
        props.formData,
        props.formData,
      );
      update.formData = {
        ...props.formData,
        type: normalizedType,
      };
      // When formData changes (edit mode), merge with pre-store items
      if (props.formData && Object.keys(props.formData).length > 0) {
        console.log(
          "=== getDerivedStateFromProps: Merging products from both APIs ===",
        );
        console.log("props.formData.products:", props.formData.products);
        console.log("state.prePurchaseItems:", state.prePurchaseItems);

        // Mark products from edit API with source, but exclude any IDs deleted locally
        let editProducts = (props.formData.products || [])
          .filter((product) => !isLocallyDeleted(product))
          .map((product) => ({
            ...product,
            source: "edit",
            is_new_product: false,
          }));

        // Mark pre-store items with source (drafts never belong to a return)
        let preStoreProducts = (
          props.isReturnForm || isAcceptedPurchase(props.formData)
            ? []
            : state.prePurchaseItems || []
        ).map(
          (product) => ({
            ...product,
            pre_store_id: product.id,
            id: 0,
            source: "pre-store",
            is_new_product: true,
          }),
        );

        // Preserve any existing pre-store items already present in state.formValues
        const existingProducts =
          (state.formValues && state.formValues.products) || [];
        const existingPreStore =
          props.isReturnForm || isAcceptedPurchase(props.formData)
          ? []
          : existingProducts.filter((p) => p && p.source === "pre-store");

        // Build a map of combined pre-store items keyed by pre_store_id to avoid duplicates
        const combinedPreStoreMap = {};
        preStoreProducts.forEach((p) => {
          if (p && p.pre_store_id) combinedPreStoreMap[p.pre_store_id] = p;
        });
        existingPreStore.forEach((p) => {
          const id = p.pre_store_id || p.id;
          if (id && !combinedPreStoreMap[id]) combinedPreStoreMap[id] = p;
        });

        const combinedPreStore = Object.values(combinedPreStoreMap);

        // Merge edit products with the combined pre-store list
        let mergedProducts = [...editProducts, ...combinedPreStore];

        // Exclude any products that were deleted locally (by id or pre_store_id)
        mergedProducts = mergedProducts.filter((p) => !isLocallyDeleted(p));

        // Deduplicate mergedProducts by preferring edit items over pre-store items
        const seen = new Set();
        const deduped = [];
        mergedProducts.forEach((p) => {
          const key = p && (p.pre_store_id ? `pre_${p.pre_store_id}` : `edit_${p.id || p.product_id || 0}`);
          if (!seen.has(key)) {
            seen.add(key);
            deduped.push(p);
          }
        });
        mergedProducts = deduped;

        console.log("Merged products:", mergedProducts);

        update.formValues = {
          ...props.formData,
          type: normalizedType,
          products: mergedProducts,
        };
        console.log("update.formValues.products:", update.formValues.products);
      }
    }
    if (props.isReturnForm !== state.isReturnForm) {
      update.isReturnForm = props.isReturnForm;
    }
    if (props.materialList !== state.materialList) {
      update.materialList = props.materialList;
    }

    return update;
  }

  initializeFormData = () => {
    let formValues = { ...this.state.formData };
    let return_products = [];

    // Ensure invoice_date has a value (use today's date if missing)
    if (!formValues.invoice_date) {
      formValues.invoice_date = moment().format("DD/MM/YYYY");
    }

    // Ensure products array exists and is properly formatted
    if (!formValues.products) {
      formValues.products = [];
    } else if (
      typeof formValues.products === "object" &&
      !Array.isArray(formValues.products)
    ) {
      // If products is an object with numeric keys, convert to array
      formValues.products = Object.values(formValues.products);
    }

    // Mark edit API products with source
    formValues.products = (formValues.products || []).map((product) => {
      if (!product.source) {
        return { ...product, source: "edit", is_new_product: false };
      }
      return product;
    });

    // Merge with pre-store items (skip any locally deleted pre-store ids)
    let preStoreProducts = (
      this.excludesDrafts() ? [] : this.state.prePurchaseItems || []
    )
      .filter((product) => product && !this.isLocallyDeleted(product))
      .map((product) => ({
        ...product,
        pre_store_id: product.id,
        id: 0,
        source: "pre-store",
        is_new_product: true,
      }));

    formValues.products = [...formValues.products, ...preStoreProducts];

    console.log(
      "=== initializeFormData: Merged products ===",
      formValues.products,
    );

    // Ensure type is always normalized for edit flow
    formValues.type = this.resolvePurchaseType(formValues, this.state.formData);

    for (let i = 0; i < formValues.products.length; i++) {
      return_products.push({
        id: formValues.products[i].id,
        is_return: false,
      });
    }
    let supplier_details = formValues.supplier_details;
    this.setState(
      {
        formValues: formValues,
        return_products: return_products,
        supplier_details: {
          ...supplier_details,
        },
      },
      () => {
        // Recalculate totals immediately after initializing form values
        if (typeof this.handleCalculateMainPrice === "function") {
          this.handleCalculateMainPrice();
        }
        // Fetch supplier details shortly after mount
        setTimeout(() => {
          this.getSupplierDetails();
        }, 1000);
      },
    );
  };

  componentDidUpdate(prevProps, prevState) {
    // If incoming formData id changed (navigated to a different purchase),
    // reset local state and reinitialize to avoid stale values.
    const incomingId = this.props.formData && this.props.formData.id;
    const prevId = prevProps.formData && prevProps.formData.id;
    if (incomingId !== prevId) {
      console.log("=== FORM DATA ID CHANGED (or mounted) ===");
      console.log("New formData:", this.props.formData);
      // Reset local pieces of state to defaults for the new formData
      this.resetLocalFormState(this.props.formData);
      // Then initialize merged products etc.
      this.initializeFormData();
    }

    // When pre-purchase items change in props or state, merge them with
    // existing products. Prefer checking props change (Redux update) so we
    // always incorporate the latest server response.
    if (
      !this.excludesDrafts() &&
      (this.props.prePurchaseItems != prevProps.prePurchaseItems ||
        this.state.prePurchaseItems != prevState.prePurchaseItems)
    ) {
      const latestPreStore =
        this.props.prePurchaseItems || this.state.prePurchaseItems || [];
      console.log("=== PRE-PURCHASE ITEMS UPDATED ===");
      console.log("Latest prePurchaseItems (props/state):", latestPreStore);

      const currentProducts = this.state.formValues.products || [];

      // Build map of existing products by pre_store_id or id to avoid duplicates
      const existingMap = {};
      currentProducts.forEach((p) => {
        const key = p && (p.pre_store_id || p.id);
        if (key !== undefined) existingMap[key] = p;
      });

      // Convert latest pre-store items into product items and merge into map
      latestPreStore.forEach((product) => {
        // skip any pre-store item that was locally deleted
        if (product && this.isLocallyDeleted(product)) return;
        const key = product.id;
        if (!existingMap[key]) {
          existingMap[key] = {
            ...product,
            pre_store_id: product.id,
            id: 0,
            source: "pre-store",
            is_new_product: true,
          };
        }
      });

      // Reconstruct mergedProducts preserving original order of currentProducts
      const mergedProducts = [...currentProducts];
      // Append any new pre-store items that were not present
      Object.values(existingMap).forEach((p) => {
        if (
          !mergedProducts.find(
            (mp) => (mp.pre_store_id || mp.id) === (p.pre_store_id || p.id),
          )
        ) {
          mergedProducts.push(p);
        }
      });

      if (!_.isEqual(mergedProducts, currentProducts)) {
        console.log("Merged products after pre-store update:", mergedProducts);
        this.setState(
          {
            formValues: {
              ...this.state.formValues,
              products: mergedProducts,
            },
            prePurchaseItems: latestPreStore,
          },
          () => {
            // ensure totals recalculated after merge
            this.handleCalculateMainPrice(mergedProducts);
          },
        );
      } else {
        console.log("No change in merged products after pre-store update.");
        // Still update prePurchaseItems in state so subsequent deletes/adds compare correctly
        if (!_.isEqual(this.state.prePurchaseItems, latestPreStore)) {
          this.setState({ prePurchaseItems: latestPreStore });
        }
      }
    }

    if (
      this.props.query.get("purchase_on_approve") !=
      prevProps.query.get("purchase_on_approve")
    ) {
      this.loadProductsFromOnApprove();
    }

    if (
      this.props.query.get("return_sale") != prevProps.query.get("return_sale")
    ) {
      this.loadReturnSale();
    }

    // Ensure formValues has products if formData was received but formValues doesn't have them
    if (
      this.props.formData &&
      this.props.formData.products &&
      (!this.state.formValues.products ||
        this.state.formValues.products.length === 0)
    ) {
      const incomingProducts = this.props.formData.products || [];
      const filteredIncoming = incomingProducts.filter((p) => p && !this.isLocallyDeleted(p));
      // Only setState if the current products are actually different
      if (!_.isEqual(this.state.formValues.products, incomingProducts)) {
        console.log("=== FIXING MISSING PRODUCTS ===");
        console.log("formData.products:", incomingProducts);
        this.setState(
          {
            formValues: {
              ...this.state.formValues,
              products: filteredIncoming,
            },
          },
          () => {
            // Ensure totals recalc after injecting products
            if (typeof this.handleCalculateMainPrice === "function") {
              this.handleCalculateMainPrice();
            }
          },
        );
      } else {
        console.log(
          "Products already match incoming formData, skipping setState.",
        );
      }
    }

    if (this.state.actionCalled) {
      if (this.state.isCreateFrom) {
        if (this.state.createSuccess) {
          this.props.enqueueSnackbar(this.state.successMessage, {
            variant: "success",
          });
          this.props.dispatch({
            type: RESET_PURCHASE,
          });

          // delete all pre-store items after successful creation
          this.props.actions.prePurchaseDelete("all");

          setTimeout(() => {
            if (this.props.query.get("purchase_on_approval") == 0) {
              this.props.navigate(
                getUserDashboardRoute(getRoleName(this.state.auth)) +
                  "/purchase-on-approve",
              );
            } else {
              this.props.navigate(
                getUserDashboardRoute(getRoleName(this.state.auth)) +
                  "/purchases",
              );
            }
          }, 1500);
        } else {
          this.setState({
            submitting: false,
          });
          this.props.enqueueSnackbar(this.state.errorMessage, {
            variant: "error",
          });
          this.props.dispatch({
            type: RESET_PURCHASE,
          });
        }
      } else {
        if (this.state.editSuccess) {
          console.log(
            "=== PURCHASE UPDATE SUCCESSFUL - CLEARING PRE-STORE ITEMS ===",
          );

          // Clear all pre-store items after successful update
          this.props.actions.prePurchaseDelete("all");
          console.log("Pre-store items cleared after purchase update");

          this.props.enqueueSnackbar(this.state.successMessage, {
            variant: "success",
          });
          this.props.dispatch({
            type: RESET_PURCHASE,
          });
          this.props.navigate(-1);
        } else {
          this.setState({
            submitting: false,
          });
          this.props.enqueueSnackbar(this.state.errorMessage, {
            variant: "error",
          });
          this.props.dispatch({
            type: RESET_PURCHASE,
          });
        }
      }
    }
  }

  handleAddNewProduct = () => {
    if (isEmpty(this.state.formValues.supplier_id)) {
      this.props.enqueueSnackbar("Please select supplier for tax calculate.", {
        variant: "error",
      });
      return;
    }

    // Determine purchase type using helper method
    const purchaseType = this.getPurchaseType();
    const itemType = purchaseType === "material" ? "Material" : "Product";

    if (!this.state.isCreateFrom) {
      this.props.enqueueSnackbar(
        `Adding new ${itemType.toLowerCase()} to this ${purchaseType} purchase.`,
        {
          variant: "info",
          autoHideDuration: 2000,
        },
      );
    }

    // Load the appropriate list based on purchase type
    if (purchaseType === "product") {
      // Load all products initially (not filtered by subcategory)
      this.fetchProductList({ all: 1, purity_price: 1 });
    } else {
      // Material list is already loaded in componentDidMount
      // But we can reload if needed
      this.props.actions.materialList({ all: 1 });
    }

    this.setState({
      productDialog: true,
      ...this.getDefaultProductFormData(),
    });
  };

  // Helper method to get purchase type with fallbacks
  getPurchaseType = () => {
    return this.resolvePurchaseType(this.state.formValues, this.state.formData);
  };

  handleSupplierChange = (event) => {
    this.updateFormValues(event.target.value, "supplier_id");
    let m = _.filter(this.state.supplierList, { id: event.target.value });
    let supplier_gst_no = "",
      advance_amount = 0;
    if (m.length) {
      supplier_gst_no = m[0].gst;
      if (
        /*(this.isSalesExecutive || this.isSalesExecutive) &&*/ !this.state
          .isAssign
      ) {
        advance_amount = m[0].advance_amount;
      }
    }
    this.setState(
      {
        supplier_gst_no: supplier_gst_no,
        formValues: {
          ...this.state.formValues,
          advance_amount: advance_amount,
        },
      },
      () => {
        this.getSupplierDetails();
      },
    );
  };

  handleDefaultChange = (event, key) => {
    this.updateFormValues(event.target.value, key);
  };

  updateFormValues = (val, key) => {
    let formValues = this.state.formValues;
    formValues[key] = val;
    this.setState(
      {
        formValues: formValues,
      },
      () => {
        this.handleCalculateMainPrice();
      },
    );
  };

  handleProductChange = (event, val) => {
    this.updateProductFormValues(val, "product_id", () => {
      let productFormValues = this.state.productFormValues;
      if (
        productFormValues.product_type != "material" &&
        productFormValues.materials.length > 0
      ) {
        //this.handleMaterialChange();
        let groupedMaterials = [];
        let materialGroups = [];
        let initialSelectedProductMaterial = [];
        let actualProductMaterials = [];
        /* group materials into array by material.group */
        productFormValues.materials.forEach((material, index) => {
          if (!isEmpty(material.group)) {
            if (!groupedMaterials[`grp_` + material.group]) {
              materialGroups.push(`grp_` + material.group);
              groupedMaterials[`grp_` + material.group] = [];
              initialSelectedProductMaterial[`grp_` + material.group] = [];
              initialSelectedProductMaterial[`grp_` + material.group].push(
                material,
              );
              actualProductMaterials.push(material);
            }
            groupedMaterials[`grp_` + material.group].push(material);
          }
        });
        console.log("Grouped Materials: ", groupedMaterials);
        console.log(
          "Initial Selected Product Material: ",
          initialSelectedProductMaterial,
        );
        console.log(
          "Object.values(groupedMaterials): ",
          Object.values(groupedMaterials),
        );
        /* if(!this.state.selectedProductMaterial){
          this.setState({
            selectedProductMaterial: initialSelectedProductMaterial
          });
        } */
        if (materialGroups.length > 0) {
          this.updateProductFormValues(materialGroups, "material_groups");
          this.updateProductFormValues(groupedMaterials, "grp_materials");
          this.updateProductFormValues(
            initialSelectedProductMaterial,
            "selected_grp_materials",
          );
          this.updateProductFormValues(
            actualProductMaterials,
            "actual_product_materials",
          );
        } else {
          this.updateProductFormValues(materialGroups, "material_groups");
          this.updateProductFormValues(groupedMaterials, "grp_materials");
          this.updateProductFormValues(
            initialSelectedProductMaterial,
            "selected_grp_materials",
          );
        }
      }
    });
  };

  handleProductFormDefaultChange = (event, key) => {
    this.updateProductFormValues(event.target.value, key);
  };

  handleSizeChange = (event, val) => {
    this.updateProductFormValues(event.target.value, "size_id");
  };

  handleWorkerChange = (event, val) => {
    this.updateProductFormValues(event.target.value, "worker_id");
  };

  fetchImageAndConvertToBase64 = async (imageUrl) => {
    console.log(imageUrl);

    try {
      console.log(imageUrl, "------- this is the image url");

      const response = await fetch(imageUrl, {
        mode: "no-cors",
        headers: {
          "Content-Type": "application/octet-stream",
          "Allow-access-Control-Origin": "*",
        },
      });
      // if (!response.ok) {
      //   throw new Error(`HTTP error! Status: ${response.status}`);
      // }
      console.log("response", response);

      const blob = await response.blob();

      // return await new Promise((resolve, reject) => {
      //   const reader = new FileReader();

      //   reader.onloadend = () => {
      //     resolve({
      //       base64: reader.result,
      //       blob: blob,
      //     });
      //   };

      //   reader.onerror = reject;
      //   reader.readAsDataURL(blob);
      // });
    } catch (error) {
      console.error("Failed to fetch and convert image:", error);
      throw error;
    }
  };

  fetchData = async (url) => {
    // Check if URL contains igi.org
    if (url.includes("igi.org")) {
      try {
        const pdfData = await extractPdfData(url);

        // Extract SUMMARY NO from the PDF data

        // Set the certificate_no with the extracted value
        const certificateNo =
          pdfData.text.report_number && pdfData.text.report_number.trim() !== ""
            ? pdfData.text.report_number
            : pdfData.text.summary_number;
        this.updateProductFormValues(certificateNo, "certificate_no");
        if (certificateNo) {
          this.setState((prevState) => ({
            scannedFields: { ...prevState.scannedFields, certificate_no: true },
          }));
        }
        return;
      } catch (error) {
        console.error("Error extracting PDF data:", error);
        return;
      }
    }

    // Original code for non-IGI URLs
    const requestOptions = {
      method: "GET",
      redirect: "follow",
    };

    try {
      const response = await fetch(url, requestOptions);
      const result = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(result, "text/html");

      // Extract the "YOU HAVE SEARCHED FOR" text
      const searchedForElement = doc.querySelector("b");
      const searchedForText = searchedForElement
        ? searchedForElement.textContent
        : "No certificate found";

      // Extract the product image
      const productImgElement = doc.querySelectorAll("img");
      console.log("productImgElement", productImgElement);

      const productImgSrc = productImgElement[2]
        ? productImgElement[2].src
        : "No product image found";

      if (productImgSrc !== "No product image found") {
        const imageData =
          await this.fetchImageAndConvertToBase64(productImgSrc);
        console.log(imageData);
      }

      console.log("YOU HAVE SEARCHED FOR:", searchedForText);
      console.log("Product Image URL:", productImgSrc);

      // Set the certificate_no with the searched text
      this.updateProductFormValues(searchedForText, "certificate_no");
      if (
        searchedForText &&
        !searchedForText.startsWith("http") &&
        searchedForText !== "No certificate found"
      ) {
        this.setState((prevState) => ({
          scannedFields: { ...prevState.scannedFields, certificate_no: true },
        }));
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  updateProductFormValues = (val, key, callBack = false) => {
    let productFormValues = this.state.productFormValues;
    let sizeList = this.state.sizeList;
    let materialFormErrors = this.state.materialFormErrors;
    productFormValues[key] = val;
    let change_default_material = this.state.change_default_material;
    // console.log(val, key, data);

    if (key == "certificate_no") {
      console.log("this is the key is the certificate ", key);
      if (typeof val === "string" && val.startsWith("http")) {
        this.debouncedFetchData(val); // Use debounced function for API call
      } else {
        console.log("The value is not a valid URL.");
      }
    }

    if (key == "product_id") {
      let m = _.filter(this.state.productList, { id: val });
      let materials = [];
      materialFormErrors = [];
      console.log("m : ", m);
      if (m.length) {
        for (let item of m[0].materials) {
          //let purities = getValuesFromKey(item.purities, 'name')
          materials.push({
            id: 0,
            material_id: item.id,
            group: item.group,
            material_name: item.name,
            weight: "",
            pakka_weight: "",
            quantity: "",
            unit_id: item.unit_id,
            unit_name: item.unit_name,
            purities: item.purities,
            purity_id: "",
            rate: "",
            amount: "",
            weight_in_gram: "",
          });
          materialFormErrors.push({
            weight: false,
            pakka_weight: false,
            quantity: false,
            material_id: false,
            purity_id: false,
            unit_id: false,
            rate: false,
          });
        }
      } else {
      }

      productFormValues.materials = [...materials];
      productFormValues.product_type = m.length ? m[0].type : "";
      productFormValues.product_name = m.length ? m[0].name : "";
      productFormValues.has_certificate = m.length
        ? m[0].certificates.length
          ? true
          : false
        : false;
      productFormValues.tax_info = m.length ? m[0].tax_info : null;
      productFormValues.product_making_charge_type = m.length
        ? m[0].making_charge_type
        : "";
      productFormValues.product_making_charge = m.length
        ? m[0].making_charge
        : 0;
      sizeList = m.length ? m[0].sizes : [];
      let paramMaterials = [...productFormValues.materials];
      let paramProductFrom = { ...productFormValues };
      //let res = this.loadDefaultWeightQty(paramProductFrom, paramMaterials);
      //productFormValues.materials = [...res];
      change_default_material = true;
    } else if (key == "size_id") {
      let m = _.filter(this.state.sizeList, { id: val });
      productFormValues.size_name = m.length ? m[0].name : "";
      if (this.state.change_default_material) {
        let paramMaterials = [...productFormValues.materials];
        let paramProductFrom = { ...productFormValues };
        //let res = this.loadDefaultWeightQty(paramProductFrom, paramMaterials);
        //productFormValues.materials = [...res];
      }
    } else if (key == "material_id") {
      let m = _.filter(this.state.materialList, { id: val });
      let materials = [];
      materialFormErrors = [];
      if (m.length) {
        materials.push({
          id: 0,
          material_id: m[0].id,
          material_name: m[0].name,
          weight: "",
          pakka_weight: "",
          quantity: "",
          unit_id: m[0].unit_id,
          unit_name: m[0].unit_name,
          purities: m[0].purities,
          purity_id: "",
          rate: "",
          amount: "",
          weight_in_gram: "",
        });
        materialFormErrors.push({
          weight: false,
          pakka_weight: false,
          quantity: false,
          purity_id: false,
          unit_id: false,
          rate: false,
        });
      }
      productFormValues.materials = [...materials];
      productFormValues.product_type = "material";
      productFormValues.product_name = m.length ? m[0].name : "";
      productFormValues.tax_info = null;
      productFormValues.product_making_charge_type = "";
      productFormValues.product_making_charge = 0;
      sizeList = this.state.sizeList;
      let paramMaterials = [...productFormValues.materials];
      let paramProductFrom = { ...productFormValues };
      //let res = this.loadDefaultWeightQty(paramProductFrom, paramMaterials);
      //productFormValues.materials = [...res];
      change_default_material = true;
    } else if (key == "grp_material_selected") {
      let grpMetArr = val.split("#");
      let groupKey = grpMetArr[0];
      let materialId = parseInt(grpMetArr[1]);
      let selectedMaterials = productFormValues.selected_grp_materials;

      let currentSelectedMaterials = [];
      let allMaterialsInGroup = productFormValues.grp_materials[groupKey]
        ? productFormValues.grp_materials[groupKey]
        : [];
      let matToAddArr = _.filter(allMaterialsInGroup, {
        material_id: materialId,
      });
      if (matToAddArr.length) {
        currentSelectedMaterials.push(matToAddArr[0]);
      }

      selectedMaterials[groupKey] = currentSelectedMaterials;
      productFormValues.selected_grp_materials = selectedMaterials;
      console.log(
        "Selected Materials after update: ",
        Object.values(productFormValues.selected_grp_materials).flat(),
      );
      //productFormValues.materials = Object.values(productFormValues.selected_grp_materials).flat();
      let newSelectedMaterials = Object.values(
        productFormValues.selected_grp_materials,
      ).flat();
      productFormValues.materials = newSelectedMaterials.map((itm, i) => {
        let findItem = productFormValues.materials.filter(
          (m) => m.material_id == itm.material_id,
        );
        if (findItem.length > 0) {
          return findItem[0];
        } else {
          return itm;
        }
      });
    } else if (key == "actual_product_materials") {
      productFormValues.materials = val;
    }

    this.setState(
      {
        productFormValues: productFormValues,
        sizeList: sizeList,
        materialFormErrors: materialFormErrors,
        change_default_material: change_default_material,
      },
      () => {
        this.calculatePrice();
        if (callBack && typeof callBack === "function") {
          callBack();
        }
      },
    );
  };

  loadDefaultWeightQty = (form, mat) => {
    let formData = { ...form };
    let materials = [...mat];
    if (!isEmpty(formData.product_id)) {
      let m = _.filter(this.state.productList, { id: formData.product_id });
      if (m.length) {
        let product = m[0];
        if (product.type == "material") {
          materials[0] = {
            ...materials[0],
            weight: product.size_materials[0].materials[0].weight,
            // weight: 0,
          };
          materials[0] = {
            ...materials[0],
            quantity: product.size_materials[0].materials[0].quantity,
          };
          materials[0] = {
            ...materials[0],
            unit_id: product.size_materials[0].materials[0].unit_id,
          };
          materials[0] = {
            ...materials[0],
            unit_name: product.size_materials[0].materials[0].unit_name,
          };
          //materials[0].weight = product.size_materials[0].materials[0].weight;
          //materials[0].quantity = product.size_materials[0].materials[0].quantity;
          //materials[0].unit_id = product.size_materials[0].materials[0].unit_id;
          //materials[0].unit_name = product.size_materials[0].materials[0].unit_name;
        } else {
          if (!isEmpty(formData.size_id)) {
            let sizeArr = _.filter(product.size_materials, {
              size_id: formData.size_id,
            });
            if (sizeArr.length) {
              let size = sizeArr[0];
              for (let i = 0; i < materials.length; i++) {
                let sm = _.filter(size.materials, {
                  material_id: materials[i].material_id,
                });
                if (sm.length) {
                  materials[i] = { ...materials[i], weight: sm[0].weight };
                  materials[i] = { ...materials[i], quantity: sm[0].quantity };
                  materials[i] = { ...materials[i], unit_id: sm[0].unit_id };
                  materials[i] = {
                    ...materials[i],
                    unit_name: sm[0].unit_name,
                  };
                }
              }
            }
          }
        }
      }
    }
    return materials;
  };

  calculatePrice = () => {
    let productFormValues = { ...this.state.productFormValues };
    let totalWeight = 0,
      tax_percentage = 0,
      tax = 0,
      rate = 0,
      totalQty = 0,
      weight = 0;
    for (let i = 0; i < productFormValues.materials.length; i++) {
      if (productFormValues.product_type == "material") {
        productFormValues.materials[i].amount =
          productFormValues.materials[i].weight &&
          productFormValues.materials[i].rate
            ? priceFormat(
                parseFloat(productFormValues.materials[i].pakka_weight) *
                  parseFloat(productFormValues.materials[i].rate),
              )
            : 0;
      } else {
        productFormValues.materials[i].amount =
          productFormValues.materials[i].weight &&
          productFormValues.materials[i].rate
            ? priceFormat(
                parseFloat(productFormValues.materials[i].weight) *
                  parseFloat(productFormValues.materials[i].rate),
              )
            : 0;
      }

      //calculateProductPrice(productFormValues.materials[i].weight, productFormValues.materials[i].rate, productFormValues.materials[i].unit_name);
      if (productFormValues.product_type == "material") {
        weight = convertUnitToGram(
          productFormValues.materials[i].unit_name,
          productFormValues.materials[i].pakka_weight,
        );
      } else {
        weight = convertUnitToGram(
          productFormValues.materials[i].unit_name,
          productFormValues.materials[i].weight,
        );
      }
      //  console.log("------------ this is convertUnitToGram", weight);

      productFormValues.materials[i].weight_in_gram = weight;
      totalWeight += weight;
      rate += productFormValues.materials[i].amount;
      totalQty += productFormValues.materials[i].quantity
        ? parseInt(productFormValues.materials[i].quantity)
        : 0;
    }
    let making_charge = productFormValues.making_charge
      ? parseFloat(productFormValues.making_charge)
      : 0;
    /*if (!isEmpty(productFormValues.product_making_charge) && !isEmpty(productFormValues.product_making_charge_type)) {
            if (productFormValues.product_making_charge_type == "per_piece") {
                making_charge = priceFormat(parseFloat(productFormValues.product_making_charge) * totalQty);
            } else if(productFormValues.product_making_charge_type == "per_gram"){
                making_charge = priceFormat(parseFloat(productFormValues.product_making_charge) * totalWeight);
            }
        }*/
    let sub_price = rate;
    let total = rate + making_charge;
    if (!isEmpty(productFormValues.rep)) {
      total += parseFloat(productFormValues.rep);
    }

    let result = null,
      gst_type = "";
    if (
      !isEmpty(productFormValues.tax_percentage) &&
      parseInt(productFormValues.tax_percentage) != 0
    ) {
      console.log("if");
      console.log(
        "productFormValues.tax_percentage : ",
        productFormValues.tax_percentage,
      );
      tax_percentage = parseFloat(productFormValues.tax_percentage);
      gst_type = productFormValues.gst_type;
      result = calculateGST(
        productFormValues.tax_info,
        total,
        this.state.supplier_gst_no,
      );
      if (result) gst_type = result.type;

      if (gst_type == "igst") {
        result = {
          ...result,
          igst: !isEmpty(tax_percentage)
            ? priceFormat((total * parseFloat(tax_percentage)) / 100, true)
            : 0 /* parseInt(tax) */,
        };
        tax = result ? parseFloat(result.igst) : 0;
      } else {
        let taxHalf = parseFloat(tax_percentage / 2);
        result = {
          ...result,
          cgst: !isEmpty(taxHalf)
            ? priceFormat((total * parseFloat(taxHalf)) / 100, true)
            : 0 /* taxHalf */,
          sgst: !isEmpty(taxHalf)
            ? priceFormat((total * parseFloat(taxHalf)) / 100, true)
            : 0 /* taxHalf */,
        };
        tax = result ? parseFloat(result.cgst + result.sgst) : 0;
      }

      //gst_type = typeof productFormValues.gst_type !== "undefined"?productFormValues.gst_type:'';
    } else {
      console.log("else");
      tax_percentage = parseFloat(
        productFormValues.gst_type == "igst"
          ? productFormValues.tax_info
            ? productFormValues.tax_info.igst
            : "0"
          : productFormValues.tax_info
            ? productFormValues.tax_info.cgst + productFormValues.tax_info.sgst
            : "0",
      );
      console.log("tax_percentage : ", tax_percentage);
      ((result = null), (gst_type = productFormValues.gst_type));
      if (productFormValues.tax_info) {
        result = calculateGST(
          productFormValues.tax_info,
          total,
          this.state.supplier_gst_no,
        );
        tax = result ? result.total : 0;
        if (result) gst_type = result.type;
      }
    }

    let cgst_tax = result ? result.cgst : 0;
    let sgst_tax = result ? result.sgst : 0;
    let igst_tax = result ? result.igst : 0;

    total += tax;
    productFormValues.total_weight = weightFormat(totalWeight);
    productFormValues.rate = priceFormat(rate);
    productFormValues.sub_price = priceFormat(sub_price);
    //productFormValues.making_charge = priceFormat(making_charge);
    productFormValues.tax_percentage = tax_percentage;
    productFormValues.tax = priceFormat(tax);
    productFormValues.total = priceFormat(total);
    productFormValues.cgst_tax = priceFormat(cgst_tax);
    productFormValues.sgst_tax = priceFormat(sgst_tax);
    productFormValues.igst_tax = priceFormat(igst_tax);
    productFormValues.gst_type = gst_type;

    this.setState({
      productFormValues: productFormValues,
    });
  };

  // Accepted purchase opened for edit: only in-stock items may change.
  isApprovedEdit = () =>
    !this.state.isCreateFrom && isAcceptedPurchase(this.state.formData);

  // Unsaved pre-store drafts only belong to new or pending purchases.
  excludesDrafts = () => this.state.isReturnForm || this.isApprovedEdit();

  getDefaultProductFormData = () => {
    return {
      productFormValues: {
        id: 0,
        product_id: "",
        material_id: "",
        product_type: "",
        product_name: "",
        certificate_no: "",
        current_image: [],
        size_id: "",
        worker_id: "",
        size_name: "",
        materials: [],
        tax_info: null,
        gross_weight: "",
        total_weight: 0,
        rate: 0,
        sub_price: 0,
        making_charge: 0,
        rep: 0,
        tax_percentage: 0,
        tax: 0,
        cgst_tax: 0,
        sgst_tax: 0,
        igst_tax: 0,
        total: 0,
        product_making_charge_type: "",
        product_making_charge: "",
        category_id: "",
        sub_category_id: "",
        gst_type: "igst",
        has_certificate: false,
      },
      productFormErrors: {
        material_id: false,
        product_id: false,
        certificate_no: false,
        size_id: false,
        worker_id: false,
        category_id: false,
        sub_category_id: false,
      },
      materialFormErrors: [],
      // index in formValues.products of the item open for editing; null when adding
      editingIndex: null,
    };
  };

  handleProductEdit = (index) => {
    const item = this.state.formValues.products[index];
    if (!item) return;

    const isMaterial = item.product_type === "material";
    const product = isMaterial
      ? null
      : _.find(this.state.productList || [], { id: item.product_id });
    const sourceMaterials = isMaterial
      ? this.state.materialList || []
      : (product && product.materials) || [];

    // Edit API sends purities as a joined string; the purity select needs the
    // option objects, so take them from the product/material master data.
    const materials = (item.materials || []).map((m) => {
      const src = _.find(sourceMaterials, { id: m.material_id });
      let purities = Array.isArray(m.purities)
        ? m.purities
        : src && Array.isArray(src.purities)
          ? src.purities
          : [];
      if (!isEmpty(m.purity_id) && !_.find(purities, { id: m.purity_id })) {
        purities = [
          ...purities,
          { id: m.purity_id, name: m.purity_name || "", value: "" },
        ];
      }
      return {
        ...m,
        group: m.group !== undefined ? m.group : src ? src.group : undefined,
        unit_name: m.unit_name || (src ? src.unit_name : ""),
        purities: purities,
      };
    });

    // Keep the item's original tax rate unless the item already carries one.
    let tax_percentage = item.tax_percentage;
    let tax_info = item.tax_info || (product ? product.tax_info : null);
    if (tax_percentage === undefined || tax_percentage === null) {
      const base =
        (parseFloat(item.sub_price) || 0) +
        (parseFloat(item.making_charge) || 0) +
        (parseFloat(item.rep) || 0);
      tax_percentage =
        base > 0
          ? Math.round(((parseFloat(item.tax) || 0) / base) * 10000) / 100
          : 0;
      // untaxed item: stop the product's default GST from being applied
      if (tax_percentage == 0) tax_info = null;
    }
    const supplierGst = this.state.supplier_gst_no || "";
    const gst_type =
      item.gst_type ||
      (supplierGst.substring(0, 2) == "19" ? "cgst_sgst" : "igst");

    const defaults = this.getDefaultProductFormData();
    this.setState({
      productDialog: true,
      editingIndex: index,
      current_image: [],
      sizeList: product ? product.sizes || [] : this.state.sizeList,
      productFormValues: {
        ...defaults.productFormValues,
        ...item,
        material_id: isMaterial
          ? item.material_id || (materials[0] ? materials[0].material_id : "")
          : "",
        materials: materials,
        tax_info: tax_info,
        has_certificate:
          item.has_certificate !== undefined
            ? item.has_certificate
            : product
              ? (product.certificates || []).length > 0
              : !isEmpty(item.certificate_no),
        tax_percentage: tax_percentage,
        gst_type: gst_type,
        making_charge: item.making_charge || 0,
        rep: item.rep || 0,
      },
      productFormErrors: defaults.productFormErrors,
      materialFormErrors: materials.map(() => ({
        weight: false,
        pakka_weight: false,
        quantity: false,
        material_id: false,
        purity_id: false,
        unit_id: false,
        rate: false,
      })),
    }, () => {
      // normalise totals (edit API sends total_weight as display text)
      this.calculatePrice();
      if (this.productFormRef.current) {
        this.productFormRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    });
  };

  handleProductEditSubmit = async () => {
    const index = this.state.editingIndex;
    const original = this.state.formValues.products[index];
    if (!original) return;

    if (this.productFormValidate()) return;

    const productFormValues = this.state.productFormValues;
    if (
      productFormValues.product_type != "material" &&
      !isEmpty(productFormValues.certificate_no) &&
      productFormValues.certificate_no != original.certificate_no
    ) {
      let res = await checkCertificateNo({
        certificate_no: productFormValues.certificate_no,
      });
      if (res.data.success && res.data.data.is_exist) {
        return this.props.enqueueSnackbar("Certificate # is duplicate.", {
          variant: "error",
        });
      }
    }

    const newImage = this.state.current_image[0]?.data_url;
    const updatedItem = {
      ...original,
      ...productFormValues,
      // keep identity so the update API edits this row instead of adding one
      id: original.id,
      pre_store_id: original.pre_store_id,
      source: original.source,
      is_new_product: original.is_new_product,
      current_image: newImage || original.current_image,
      is_edited: true,
    };

    const products = [...this.state.formValues.products];
    products[index] = updatedItem;
    const defaults = this.getDefaultProductFormData();
    this.setState(
      {
        productDialog: false,
        current_image: [],
        ...defaults,
        formValues: { ...this.state.formValues, products: products },
      },
      () => this.handleCalculateMainPrice(products),
    );
    this.props.enqueueSnackbar(
      "Item updated. Save the purchase to apply changes.",
      { variant: "success" },
    );
  };

  handleMaterialFormChange = (event, index, key) => {
    let productFormValues = { ...this.state.productFormValues };
    let materials = [...productFormValues.materials];
    materials[index] = { ...materials[index], [key]: event.target.value };
    console.log("key : " + key);
    console.log("value : " + event.target.value);
    console.log("materials[index] : ", materials[index]);
    //materials[index][key] = event.target.value;

    if (key == "purity_id" && productFormValues.product_type == "material") {
      console.log("materials[index].purity_id : ", materials[index].purity_id);
      console.log("materials[index].purities : ", materials[index].purities);
      let prioritySelected = materials[index].purities.filter(
        (itm) => itm.id == materials[index].purity_id,
      );
      console.log("prioritySelected : ", prioritySelected);
      materials[index] = {
        ...materials[index],
        pakka_weight:
          prioritySelected[0].value != ""
            ? parseFloat(
                (parseFloat(materials[index].weight) *
                  parseFloat(prioritySelected[0].value)) /
                  100,
              ).toFixed(2)
            : parseFloat(materials[index].weight),
      };
      console.log("materials[index] : ", materials[index]);
    }

    if (key == "weight" && productFormValues.product_type == "material") {
      let prioritySelected = materials[index].purities.filter(
        (itm) => itm.id == materials[index].purity_id,
      );
      console.log("prioritySelected : ", prioritySelected);
      let wt = materials[index].weight != "" ? materials[index].weight : 0;
      materials[index] = {
        ...materials[index],
        pakka_weight:
          prioritySelected[0].value != ""
            ? parseFloat(
                (parseFloat(wt) * parseFloat(prioritySelected[0].value)) / 100,
              ).toFixed(2)
            : parseFloat(wt),
      };
      console.log("materials[index] : ", materials[index]);
      //productFormValues.materials = [...materials];
    }

    if (key == "unit_id") {
      let m = _.filter(this.state.unitList, { id: event.target.value });
      //materials[index].unit_name = m.length ? m[0].name : '';
      materials[index] = {
        ...materials[index],
        unit_name: m.length ? m[0].name : "",
      };
    }
    productFormValues.materials = [...materials];

    if (key == "weight" && materials.length > 1) {
      // Gold (index 0) is always displayed net of every other material's weight.
      // "Gross" is tracked explicitly in productFormValues.gross_weight (per-dialog
      // state, reset for every new product) so the split stays correct no matter
      // which field - gold or a stone - is typed first or edited again later.
      if (index == 0) {
        // Just remember the typed value as gross - don't rewrite the field the
        // user is actively typing into here, or every keystroke gets reformatted
        // out from under them (see handleGoldWeightBlur for the net recompute).
        productFormValues.gross_weight = materials[0].weight;

        // Gold weight changed, so the stones' weight (and hence value) that were
        // entered against the old gross no longer add up - reset them and force
        // re-entry rather than silently keeping a now-inconsistent total price.
        for (let i = 1; i < materials.length; i++) {
          materials[i] = { ...materials[i], weight: "", pakka_weight: "", amount: 0 };
        }
        productFormValues.materials = [...materials];
      } else {
        if (isEmpty(productFormValues.gross_weight)) {
          // First stone weight entered before gold's own field was ever typed into:
          // treat gold's current (pre-edit) display as the implicit gross baseline.
          let priorOthersTotal = 0;
          for (let i = 1; i < materials.length; i++) {
            priorOthersTotal += convertUnitToGram(
              this.state.productFormValues.materials[i].unit_name,
              this.state.productFormValues.materials[i].weight,
            );
          }
          productFormValues.gross_weight =
            (parseFloat(this.state.productFormValues.materials[0].weight) || 0) +
            priorOthersTotal;
        }

        let othersTotal = 0;
        for (let i = 1; i < materials.length; i++) {
          othersTotal += convertUnitToGram(materials[i].unit_name, materials[i].weight);
        }
        let gross = parseFloat(productFormValues.gross_weight) || 0;
        materials[0].weight = (gross - othersTotal).toFixed(3);

        let prioritySelected = materials[0].purities.filter(
          (itm) => itm.id == materials[0].purity_id,
        );

        if (productFormValues.product_type == "material") {
          materials[0].pakka_weight =
            prioritySelected[0].value != ""
              ? parseFloat(
                  (parseFloat(materials[0].weight) *
                    parseFloat(prioritySelected[0].value)) /
                    100,
                ).toFixed(3)
              : parseFloat(materials[0].weight).toFixed(3);
        }
      }
    }

    console.log("productFormValues : ", productFormValues);
    this.setState(
      {
        productFormValues: productFormValues,
      },
      () => {
        this.calculatePrice();
      },
    );
  };

  // Gold's own Total Weight field holds whatever the user typed (gross) while
  // they're still typing. Once they leave the field, net it against every
  // other material's current weight - deferred to blur so reformatting to
  // .toFixed(3) on every keystroke doesn't fight the user mid-edit.
  handleGoldWeightBlur = () => {
    let productFormValues = { ...this.state.productFormValues };
    let materials = [...productFormValues.materials];
    if (materials.length <= 1) return;

    let othersTotal = 0;
    for (let i = 1; i < materials.length; i++) {
      othersTotal += convertUnitToGram(materials[i].unit_name, materials[i].weight);
    }
    let gross = parseFloat(productFormValues.gross_weight) || 0;
    materials[0] = { ...materials[0], weight: (gross - othersTotal).toFixed(3) };

    if (productFormValues.product_type == "material") {
      let prioritySelected = materials[0].purities.filter(
        (itm) => itm.id == materials[0].purity_id,
      );
      materials[0].pakka_weight =
        prioritySelected[0] && prioritySelected[0].value != ""
          ? parseFloat(
              (parseFloat(materials[0].weight) *
                parseFloat(prioritySelected[0].value)) /
                100,
            ).toFixed(3)
          : parseFloat(materials[0].weight).toFixed(3);
    }

    productFormValues.materials = materials;
    this.setState({ productFormValues: productFormValues }, () => {
      this.calculatePrice();
    });
  };

  updateProductMakingCharge = (event) => {
    let productFormValues = { ...this.state.productFormValues };
    productFormValues.making_charge = event.target.value;
    let tax = 0;
    let making_charge = event.target.value ? parseFloat(event.target.value) : 0;
    let total = productFormValues.sub_price
      ? parseFloat(productFormValues.sub_price)
      : 0;
    total += making_charge;
    if (!isEmpty(productFormValues.rep)) {
      total += parseFloat(productFormValues.rep);
    }
    let result = null,
      gst_type = productFormValues.gst_type;
    if (productFormValues.tax_info) {
      result = calculateGST(
        productFormValues.tax_info,
        total,
        this.state.supplier_gst_no,
      );
      tax = result ? result.total : 0;
      if (result) gst_type = result.type;
    }

    //productFormValues.current_image[0]=this.state.current_image;
    productFormValues.current_image = this.state.current_image[0]?.data_url;

    let cgst_tax = result ? result.cgst : 0;
    let sgst_tax = result ? result.sgst : 0;
    let igst_tax = result ? result.igst : 0;
    total += tax;
    productFormValues.tax = priceFormat(tax);
    productFormValues.total = priceFormat(total);
    productFormValues.cgst_tax = priceFormat(cgst_tax);
    productFormValues.sgst_tax = priceFormat(sgst_tax);
    productFormValues.igst_tax = priceFormat(igst_tax);
    productFormValues.gst_type = gst_type;
    this.setState({
      productFormValues: productFormValues,
    });
  };

  handleProductDialogClose = (event, reason) => {
    if (reason && reason == "backdropClick") return;
    this.setState({
      productDialog: false,
      editingIndex: null,
    });
  };

  handleProductDelete = (index) => {
    this.setState({
      deletingIndex: index,
      deleteDialogOpen: true,
      // row indexes shift on delete, so drop any edit in progress
      ...(this.state.editingIndex !== null
        ? { productDialog: false, editingIndex: null }
        : {}),
    });
  };

  handleProductSubmit = async () => {
    if (this.state.editingIndex !== null) {
      return this.handleProductEditSubmit();
    }
    console.log(this.state);
    let hasErr = this.productFormValidate();

    // Validate product type matches purchase type (especially for edit mode)
    if (!hasErr) {
      const purchaseType = this.getPurchaseType();
      const productType = this.state.productFormValues.product_type;

      // In edit mode, ensure new product type matches existing purchase type
      if (
        !this.state.isCreateFrom &&
        this.state.formValues.products &&
        this.state.formValues.products.length > 0
      ) {
        const existingProductType =
          this.state.formValues.products[0].product_type;
        // For material purchase, product_type should be "material"
        // For product purchase, product_type should not be "material"
        if (purchaseType === "material" && productType !== "material") {
          this.props.enqueueSnackbar(
            "Cannot add product to material purchase. Please add only materials.",
            {
              variant: "error",
            },
          );
          return;
        }
        if (purchaseType === "product" && productType === "material") {
          this.props.enqueueSnackbar(
            "Cannot add material to product purchase. Please add only products.",
            {
              variant: "error",
            },
          );
          return;
        }
      }

      //check certificate is unique
      let res = await checkCertificateNo({
        certificate_no: this.state.productFormValues.certificate_no,
      });
      if (res.data.success && res.data.data.is_exist) {
        return this.props.enqueueSnackbar("Certificate # is duplicate.", {
          variant: "error",
        });
      }

      let formValues = { ...this.state.formValues };
      let _data = {
        ...this.state.productFormValues,
        current_image: this.state.current_image[0]?.data_url,
      };

      /* save product into api */
      console.log("Saving product to API:", this.state.formValues.products);
      try {
        let savedProduct = await purchasePreStore(_data);
        console.log("Product saved successfully:", savedProduct);
        /* save pre-store record id in formValues product for deletion, but use id=0 so update API treats it as a new purchase product */
        _data.pre_store_id = savedProduct.data.data.id;
        _data.id = 0;
        _data.is_new_product = true; // Mark as new product for edit mode
        _data.source = "pre-store"; // Mark as from pre-store API
        console.log("Saved pre-store record ID:", _data.pre_store_id);
      } catch (error) {
        console.error("Error saving product:", error);
        return this.props.enqueueSnackbar(
          "An error occurred while saving the product.",
          {
            variant: "error",
          },
        );
      }

      // console.log("this hdkh", this.state.productFormValues);
      let products = [...formValues.products];

      this.setState(
        {
          current_image: [],
          formValues: {
            ...formValues,
            products: this.state.formValues.products.concat([_data]),
          },
          productFormValues: {
            ..._data,
            certificate_no: "",
            size_id: "",
          },
          change_default_material: false,
          //productDialog: false,
        },
        () => {
          this.props.actions.purchasePreStoreList({ all: 1 });
          this.handleCalculateMainPrice();
        },
      );
      this.props.enqueueSnackbar("Product added successfully.", {
        variant: "success",
      });
      console.log(this.state.formValues);
    }
  };

  productFormValidate = () => {
    let productFormValues = this.state.productFormValues;
    let productFormErrors = this.state.productFormErrors;
    let materialFormErrors = this.state.materialFormErrors;
    let hasErr = false;
    if (this.state.formValues.type == "product") {
      if (isEmpty(productFormValues.product_id)) {
        productFormErrors.product_id = true;
        hasErr = true;
      } else {
        productFormErrors.product_id = false;
      }
    } else {
      if (isEmpty(productFormValues.material_id)) {
        productFormErrors.material_id = true;
        hasErr = true;
      } else {
        productFormErrors.material_id = false;
      }
    }
    if (
      productFormValues.product_type != "material" &&
      productFormValues.has_certificate
    ) {
      if (
        isEmpty(productFormValues.certificate_no) ||
        productFormValues.certificate_no.startsWith("http") ||
        !/^[A-Za-z0-9]+$/.test(productFormValues.certificate_no)
      ) {
        productFormErrors.certificate_no = true;
        hasErr = true;
      } else {
        productFormErrors.certificate_no = false;
      }
      if (isEmpty(productFormValues.size_id)) {
        productFormErrors.size_id = true;
        hasErr = true;
      } else {
        productFormErrors.size_id = false;
      }
    } else {
      productFormErrors.certificate_no = false;
      productFormErrors.size_id = false;
    }
    if (productFormValues.product_type == "in_house") {
      /*if (isEmpty(productFormValues.worker_id)) {
                productFormErrors.worker_id = true;
                hasErr = true;
            } else {
                productFormErrors.worker_id = false;
            }*/
    }

    if (!productFormValues.materials.length) {
      hasErr = true;
    }
    for (let i = 0; i < productFormValues.materials.length; i++) {
      if (isEmpty(productFormValues.materials[i].weight)) {
        materialFormErrors[i].weight = true;
        hasErr = true;
      } else {
        materialFormErrors[i].weight = false;
      }

      if (productFormValues.product_type == "material") {
        if (isEmpty(productFormValues.materials[i].pakka_weight)) {
          materialFormErrors[i].pakka_weight = true;
          hasErr = true;
        } else {
          materialFormErrors[i].pakka_weight = false;
        }
      }
      /*if (isEmpty(productFormValues.materials[i].quantity)) {
                materialFormErrors[i].quantity = true;
                hasErr = true;
            } else {
                materialFormErrors[i].quantity = false;
            }*/
      if (isEmpty(productFormValues.materials[i].purity_id)) {
        materialFormErrors[i].purity_id = true;
        hasErr = true;
      } else {
        materialFormErrors[i].purity_id = false;
      }
      if (isEmpty(productFormValues.materials[i].purity_id)) {
        materialFormErrors[i].purity_id = true;
        hasErr = true;
      } else {
        materialFormErrors[i].purity_id = false;
      }
      if (isEmpty(productFormValues.materials[i].unit_id)) {
        materialFormErrors[i].unit_id = true;
        hasErr = true;
      } else {
        materialFormErrors[i].unit_id = false;
      }
      if (isEmpty(productFormValues.materials[i].rate)) {
        materialFormErrors[i].rate = true;
        hasErr = true;
      } else {
        materialFormErrors[i].rate = false;
      }
    }

    //check if has same certificate no
    if (
      !isEmpty(productFormValues.certificate_no) &&
      productFormValues.product_type != "material"
    ) {
      for (let i = 0; i < this.state.formValues.products.length; i++) {
        if (i === this.state.editingIndex) continue;
        if (
          productFormValues.certificate_no ==
          this.state.formValues.products[i].certificate_no
        ) {
          hasErr = true;
          this.props.enqueueSnackbar("Certificate # is duplicate.", {
            variant: "error",
          });
          break;
        }
      }
    }

    // console.log(productFormErrors);
    // console.log(materialFormErrors);

    this.setState({
      productFormErrors: productFormErrors,
      materialFormErrors: materialFormErrors,
    });
    return hasErr;
  };

  handleDialogClose = () => {
    this.setState({
      deleteDialogOpen: false,
      deletingIndex: 0,
      deleteLoading: false,
    });
  };

  returnDialogClose = () => {
    this.setState({
      returnDialogOpen: false,
    });
  };

  handleDeleteConfirm = async () => {
    this.setState({ deleteLoading: true });
    let formValues = this.state.formValues;
    let proIdxData = formValues.products[this.state.deletingIndex];

    if (proIdxData.source === "pre-store" || proIdxData.is_new_product) {
      const preStoreId = proIdxData.pre_store_id || proIdxData.id;
      try {
        const res = await this.props.actions.prePurchaseDelete(preStoreId);
        if (res && res.data && !res.data.success) {
          this.props.enqueueSnackbar(res.data.message || "Failed to delete product.", { variant: "error" });
          this.setState({ deleteLoading: false });
          return;
        }
      } catch (error) {
        const errMsg = error?.response?.data?.message || error?.message || "Failed to delete product. Please try again.";
        this.props.enqueueSnackbar(errMsg, { variant: "error" });
        this.setState({ deleteLoading: false });
        return;
      }

      // API succeeded — now remove from UI
      let updatedProducts = formValues.products.filter(
        (_, index) => index !== this.state.deletingIndex,
      );
      const totalsNow = this.getCalculatedPurchaseTotals(updatedProducts);
      this.setState(
        {
          formValues: { ...formValues, products: updatedProducts, ...totalsNow },
          deleteDialogOpen: false,
          deleteLoading: false,
        },
        () => {
          this.handleCalculateMainPrice(updatedProducts);
          setTimeout(() => {
            this.props.actions.purchasePreStoreList({ all: 1 });
          }, 500);
        },
      );
    } else if (
      proIdxData.source === "edit" ||
      (proIdxData.id && !proIdxData.is_new_product)
    ) {
      try {
        const deleteRes = await this.props.actions.purchaseProductDelete(
          this.state.formData.id,
          proIdxData.id,
        );
        if (deleteRes && deleteRes.data && !deleteRes.data.success) {
          this.props.enqueueSnackbar(deleteRes.data.message || "Failed to delete product.", { variant: "error" });
          this.setState({ deleteLoading: false });
          return;
        }
      } catch (error) {
        const errMsg = error?.response?.data?.message || error?.message || "Failed to delete product. Please try again.";
        this.props.enqueueSnackbar(errMsg, { variant: "error" });
        this.setState({ deleteLoading: false });
        return;
      }

      // API succeeded — fetch latest data from server
      let updatedProducts = formValues.products.filter(
        (_, index) => index !== this.state.deletingIndex,
      );

      try {
        const res = await purchaseRawEdit(this.state.formData.id);
        if (res.data && res.data.success) {
          const latest = res.data.data || {};
          const editProducts = (latest.products || []).map((p) => ({
            ...p,
            source: "edit",
            is_new_product: false,
          }));
          const preStoreProducts = (this.state.prePurchaseItems || []).map(
            (product) => ({
              ...product,
              pre_store_id: product.id,
              id: 0,
              source: "pre-store",
              is_new_product: true,
            }),
          );
          updatedProducts = [...editProducts, ...preStoreProducts];
        }
      } catch (err) {
        console.error("Error fetching latest purchase after delete:", err);
      }

      // Remove from formData
      const newFormData = { ...(this.state.formData || {}) };
      if (newFormData.products && Array.isArray(newFormData.products)) {
        newFormData.products = newFormData.products.filter((p) => {
          const pid = p && (p.id || p.pre_store_id || 0);
          const removedId = proIdxData && (proIdxData.id || proIdxData.pre_store_id || 0);
          return pid !== removedId;
        });
      }

      // Clean up locallyDeletedProductIds
      const deletedKey = this.getDeletedKey(proIdxData) || proIdxData.id;
      this.setState((prevState) => {
        const next = (prevState.locallyDeletedProductIds || []).filter(
          (i) => i !== deletedKey && i !== proIdxData.id && i !== String(proIdxData.id),
        );
        try {
          window.sessionStorage.setItem("locallyDeletedProductIds", JSON.stringify(next));
        } catch (e) {}
        return { locallyDeletedProductIds: next };
      });

      const totalsNow = this.getCalculatedPurchaseTotals(updatedProducts);
      this.setState(
        {
          formValues: { ...formValues, products: updatedProducts, ...totalsNow },
          formData: newFormData,
          deleteDialogOpen: false,
          deleteLoading: false,
        },
        () => {
          this.handleCalculateMainPrice(updatedProducts);
          this.props.actions.purchasePreStoreList({ all: 1 });
        },
      );
    } else {
      // Unknown source — just remove locally
      let updatedProducts = formValues.products.filter(
        (_, index) => index !== this.state.deletingIndex,
      );
      const totalsNow = this.getCalculatedPurchaseTotals(updatedProducts);
      this.setState(
        {
          formValues: { ...formValues, products: updatedProducts, ...totalsNow },
          deleteDialogOpen: false,
          deleteLoading: false,
        },
        () => this.handleCalculateMainPrice(updatedProducts),
      );
    }
  };

  getCalculatedPurchaseTotals = (products = this.state.formValues.products) => {
    const currentFormValues = this.state.formValues;
    // helper to safely parse numbers and treat NaN/undefined as 0
    // Accepts formatted strings like "₹1,234.00" or "1,234.00" and returns numeric value
    const toNum = (v) => {
      if (v === undefined || v === null) return 0;
      if (typeof v === "number") return isNaN(v) ? 0 : v;
      const s = String(v).replace(/[^0-9.-]+/g, "");
      const n = parseFloat(s);
      return isNaN(n) ? 0 : n;
    };

    let taxable_amount = 0,
      tax = 0,
      total_amount = 0,
      discount = 0,
      total_payable = 0,
      paid_amount = 0,
      due_amount = 0,
      cgst_tax = 0,
      sgst_tax = 0,
      igst_tax = 0,
      total_sub_total = 0;

    products = products || [];
    for (let i = 0; i < products.length; i++) {
      const p = products[i] || {};
      const sub = toNum(p.sub_price);
      const making = toNum(p.making_charge);
      const rep = toNum(p.rep);
      const t = toNum(p.tax);
      const total = toNum(p.total);
      const cgst = toNum(p.cgst_tax);
      const sgst = toNum(p.sgst_tax);
      const igst = toNum(p.igst_tax);

      taxable_amount += sub + making + rep;
      tax += t;
      total_amount += total;
      cgst_tax += cgst;
      sgst_tax += sgst;
      igst_tax += igst;
      total_sub_total += sub + making;
    }

    taxable_amount = priceFormat(taxable_amount, true);
    tax = priceFormat(tax, true);
    total_amount = priceFormat(total_amount, true);

    if (!isEmpty(currentFormValues.discount)) {
      discount = toNum(currentFormValues.discount);
    }

    // ensure return_amount is numeric
    const returnAmt = toNum(this.state.return_amount);

    total_payable = priceFormat(total_amount - discount - returnAmt, true);

    if (!isEmpty(currentFormValues.paid_amount)) {
      paid_amount = toNum(currentFormValues.paid_amount);
    }

    let advance_amount = toNum(currentFormValues.advance_amount);

    due_amount = priceFormat(toNum(total_payable) - paid_amount, true);
    if (currentFormValues.pay_from_advance) {
      due_amount = advance_amount > due_amount ? 0 : priceFormat(toNum(due_amount) - advance_amount, true);
    }

    return {
      taxable_amount,
      tax,
      total_amount,
      total_payable,
      due_amount,
      cgst_tax: priceFormat(cgst_tax, true),
      sgst_tax: priceFormat(sgst_tax, true),
      igst_tax: priceFormat(igst_tax, true),
      total_sub_total: priceFormat(total_sub_total),
    };
  };

  handleCalculateMainPrice = (products = this.state.formValues.products) => {
    let formValues = {
      ...this.state.formValues,
      products: [...products],
      ...this.getCalculatedPurchaseTotals(products),
    };
    this.setState({
      formValues: formValues,
    });
  };

  handleSubmit = () => {
    let formValues = this.state.formValues;
    let return_sale_data = this.state.return_sale_data;
    let hasErr = this.formValidate();
    if (formValues.products.length == 0) {
      this.props.enqueueSnackbar("Please add at least one product", {
        variant: "error",
      });
      return false;
    }
    if (!hasErr && formValues.products.length) {
      const calculatedTotals = this.getCalculatedPurchaseTotals(
        formValues.products,
      );
      this.setState({
        submitting: true,
      });
      if (this.state.isCreateFrom) {
        let data = {
          ...this.state.formValues,
          ...calculatedTotals,
          current_image: this.state.current_image[0]?.data_url,
          on_approval:
            this.props.query.get("purchase_on_approval") == 0 ? true : false,
          on_approval_id: this.props.query.get("purchase_on_approve"),
          return_sale_id: return_sale_data ? return_sale_data.id : "",
        };
        this.props.actions.purchaseStore(data);
      } else {
        // For edit mode, prepare data with all products (edit + pre-store)
        let updateData = {
          ...this.state.formValues,
          ...calculatedTotals,
          // Filter out source, is_new_product, and pre_store_id fields before sending to API
          products: this.state.formValues.products.map((product) => {
            const { source, is_new_product, pre_store_id, ...cleanProduct } =
              product;
            return cleanProduct;
          }),
        };

        console.log("=== UPDATING PURCHASE WITH ALL PRODUCTS ===");
        console.log(
          "Total products before cleaning:",
          this.state.formValues.products.length,
        );
        console.log("Products detail before cleaning:");
        this.state.formValues.products.forEach((p, idx) => {
          console.log(
            `  [${idx}] id=${p.id}, source=${p.source}, pre_store_id=${p.pre_store_id}`,
          );
        });

        console.log("Products detail after cleaning:");
        updateData.products.forEach((p, idx) => {
          console.log(`  [${idx}] id=${p.id}`);
        });

        console.log(
          "Product IDs being sent to API:",
          updateData.products.map((p) => p.id),
        );
        console.log("Products by source:", {
          edit: this.state.formValues.products.filter(
            (p) => p.source === "edit",
          ).length,
          "pre-store": this.state.formValues.products.filter(
            (p) => p.source === "pre-store",
          ).length,
        });
        console.log(
          "Final cleaned products count:",
          updateData.products.length,
        );

        this.props.actions.purchaseUpdate(this.state.formData.id, updateData);
      }
    }
  };

  formValidate = () => {
    let formErrors = this.state.formErrors;
    let formValues = this.state.formValues;
    let hasErr = false;
    if (isEmpty(formValues.supplier_id)) {
      formErrors.supplier_id = true;
      hasErr = true;
    } else {
      formErrors.supplier_id = false;
    }
    if (isEmpty(formValues.invoice_date)) {
      formErrors.invoice_date = true;
      hasErr = true;
    } else {
      formErrors.invoice_date = false;
    }
    /*if (isEmpty(formValues.paid_amount)) {
            formErrors.paid_amount = true;
            hasErr = true;
        } else {
            formErrors.paid_amount = false;
        }*/
    if (isEmpty(formValues.due_date)) {
      formErrors.due_date = true;
      hasErr = true;
    } else {
      formErrors.due_date = false;
    }
    if (
      !isEmpty(formValues.total_payable) &&
      !isEmpty(formValues.paid_amount)
    ) {
      if (
        parseFloat(formValues.paid_amount) >
        parseFloat(formValues.total_payable)
      ) {
        hasErr = true;
        this.props.enqueueSnackbar(
          "Paid amount must be less than or equal to payable amount.",
          { variant: "error" },
        );
      }
    }
    this.setState({
      formErrors: formErrors,
    });
    return hasErr;
  };

  getSupplierDetails = () => {
    if (!isEmpty(this.state.formValues.supplier_id)) {
      let m = _.filter(this.state.supplierList, {
        id: this.state.formValues.supplier_id,
      });
      if (m.length) {
        this.setState({
          supplier_details: {
            ...this.state.supplier_details,
            name: !isEmpty(m[0].name) ? m[0].name : "",
            company_name: !isEmpty(m[0].company_name) ? m[0].company_name : "",
            mobile: !isEmpty(m[0].mobile) ? m[0].mobile : "",
            city: !isEmpty(m[0].city) ? m[0].city : "",
            gst: !isEmpty(m[0].gst) ? m[0].gst : "",
            address: !isEmpty(m[0].address) ? m[0].address : "",
            pincode: !isEmpty(m[0].pincode) ? m[0].pincode : "",
          },
        });
      }
    }
  };

  handleCategoryChange = (event) => {
    this.updateProductFormValues(event.target.value, "category_id");
    if (isEmpty(event.target.value)) {
      this.props.dispatch({
        type: RESET_SUB_CATEGORY_LIST,
      });
    } else {
      this.props.actions.subCategoryList({
        all: 1,
        category_id: event.target.value,
      });
    }
    this.props.actions.materialList({
      all: 1,
      category_id: event.target.value,
    });
    this.updateProductFormValues("", "sub_category_id");
    this.updateProductFormValues("", "product_id");
    this.props.dispatch({
      type: RESET_PRODUCT_LIST,
    });

    if (this.state.formValues.type == "material") {
      if (event.target.value) {
        this.loadSizeMaterialsForMaterial({ category_id: event.target.value });
      } else {
        this.setState({
          sizeList: [],
        });
      }
    }
  };

  loadSizeMaterialsForMaterial = async (params) => {
    let res = await sizeListRaw({ all: 1, ...params });
    if (res.data.success) {
      this.setState({
        sizeList: res.data.data.items,
      });
    }
  };

  onChangeCurrent_image = (imageList, addUpdateIndex) => {
    // data for submit
    console.log("-----add Current image", imageList, addUpdateIndex);
    this.setState({
      current_image: imageList,
    });
    console.log(this.state.current_image);
  };

  handleSubCategoryChange = (event) => {
    this.updateProductFormValues(event.target.value, "sub_category_id");
    if (this.state.formValues.type == "material") {
      if (event.target.value) {
        this.loadSizeMaterialsForMaterial({
          sub_category_id: event.target.value,
        });
      } else {
        this.setState({
          sizeList: [],
        });
      }
    } else {
      if (event.target.value) {
        // Filter products by subcategory
        this.fetchProductList({
          all: 1,
          sub_category_id: event.target.value,
          purity_price: 1,
        });
      } else {
        // Load all products when subcategory is cleared
        this.fetchProductList({
          all: 1,
          purity_price: 1,
        });
      }
      this.updateProductFormValues("", "product_id");
      this.props.dispatch({
        type: RESET_PRODUCT_LIST,
      });
    }
  };

  handleCheckBox = (e, index) => {
    let products = this.state.formValues.products;
    let return_products = this.state.return_products;
    let product = products[index];
    if (product.product_type == "material") {
      this.setState({
        materialReturnDialog: true,
        actionProductIndex: index,
      });
      return;
    }
    return_products[index].is_return = e.target.checked;
    this.setState(
      {
        return_products: return_products,
      },
      () => {
        this.calculateReturnAmount();
      },
    );
  };

  handleReturn = () => {
    this.setState({
      returnDialogOpen: true,
    });
  };

  handleReturnConfirm = async () => {
    this.setState({
      submitting: true,
    });
    let res = await purchaseReturn(this.state.formData.id, {
      return_products: this.state.return_products,
      return_data: this.state.formValues,
      return_amount: this.state.return_amount,
      product_amount: this.state.product_amount,
      return_charge: this.state.return_charge,
      return_date: this.state.return_date,
      payment_type: this.state.payment_type,
      return_payment_mode: this.state.return_payment_mode,
      return_amount_from_wallet: priceFormat(
        parseFloat(this.state.return_amount) -
          parseFloat(this.state.formValues.due_amount),
      ),
    });
    if (res.data.success) {
      this.props.actions.cartList();
      this.props.enqueueSnackbar(res.data.message, { variant: "success" });
      this.props.navigate(
        getUserDashboardRoute(getRoleName(this.state.auth)) + "/purchases",
      );
    } else {
      this.setState({
        submitting: false,
      });
      this.props.enqueueSnackbar(res.data.message, { variant: "error" });
    }
  };

  handleReturnDialogClose = (event, reason) => {
    if (reason && reason == "backdropClick") return;
    this.setState({
      materialReturnDialog: false,
    });
  };

  handleCancelReturn = () => {
    let { formValues, actionProductIndex, return_products } = this.state;
    formValues.products[actionProductIndex].materials[0].return_weight = 0;
    formValues.products[actionProductIndex].materials[0].return_qty = 0;
    return_products[actionProductIndex].is_return = false;
    this.setState({
      return_products: return_products,
      formValues: formValues,
      materialReturnDialog: false,
    });
  };

  handleReturnMaterialSubmit = () => {
    let { formValues, actionProductIndex } = this.state;
    const actionProduct = formValues.products[actionProductIndex];
    let err = false;
    if (
      !actionProduct.materials[0].return_weight ||
      parseFloat(actionProduct.materials[0].return_weight) >
        parseFloat(actionProduct.materials[0].avl_weight)
    ) {
      err = true;
      this.setState({
        return_weight_error: true,
      });
      if (
        parseFloat(actionProduct.materials[0].return_weight) >
        parseFloat(actionProduct.materials[0].avl_weight)
      ) {
        this.props.enqueueSnackbar(
          "Weight can't be more than available weight.",
          { variant: "error" },
        );
      }
    } else {
      this.setState({
        return_weight_error: false,
      });
    }
    if (
      actionProduct.materials[0].return_qty &&
      parseFloat(actionProduct.materials[0].return_qty) >
        parseFloat(actionProduct.materials[0].avl_qty)
    ) {
      err = true;
      this.setState({
        return_qty_error: true,
      });
      if (
        parseFloat(actionProduct.materials[0].return_qty) >
        parseFloat(actionProduct.materials[0].avl_qty)
      ) {
        this.props.enqueueSnackbar(
          "Quantity can't be more than available quantity.",
          { variant: "error" },
        );
      }
    } else {
      this.setState({
        return_qty_error: false,
      });
    }
    if (!err) {
      let return_products = this.state.return_products;
      return_products[actionProductIndex].is_return = true;
      this.setState(
        {
          materialReturnDialog: false,
          return_products: return_products,
        },
        () => {
          this.calculateReturnAmount();
        },
      );
    }
  };

  calculateReturnAmount = () => {
    let { formValues, actionProductIndex } = this.state;
    let return_products = this.state.return_products;
    let return_amount = 0,
      return_charge = 0,
      product_amount = 0;
    for (let i = 0; i < return_products.length; i++) {
      if (return_products[i].is_return) {
        if (formValues.products[i].product_type == "material") {
          let return_weight = parseFloat(
            formValues.products[i].materials[0].return_weight,
          );
          return_weight = formValues.products[i].materials[0].purity_info.value
            ? (return_weight *
                parseFloat(
                  formValues.products[i].materials[0].purity_info.value,
                )) /
              100
            : return_weight;

          let thisAmt = priceFormat(
            parseFloat(return_weight) *
              parseFloat(formValues.products[i].materials[0].rate),
          );
          let thisReturnCharge = formValues.have_return_charge
            ? parseFloat(formValues.products[i].return_charge_percent) > 0
              ? priceFormat(
                  (thisAmt *
                    parseFloat(formValues.products[i].return_charge_percent)) /
                    100,
                )
              : 0
            : 0;
          formValues.products[i].return_amount = thisAmt;
          formValues.products[i].return_charge = thisReturnCharge;

          return_amount += thisAmt - thisReturnCharge;
          return_charge += thisReturnCharge;
          product_amount += thisAmt;
        } else {
          let thisAmt = parseFloat(formValues.products[i].total);
          let thisReturnCharge = formValues.have_return_charge
            ? parseFloat(formValues.products[i].return_charge_percent) > 0
              ? (thisAmt *
                  parseFloat(formValues.products[i].return_charge_percent)) /
                100
              : 0
            : 0;
          formValues.products[i].return_amount = thisAmt;
          formValues.products[i].return_charge = thisReturnCharge;
          return_amount += thisAmt - thisReturnCharge;
          return_charge += thisReturnCharge;
          product_amount += thisAmt;
        }
      }
    }

    this.setState({
      return_amount: priceFormat(return_amount, true),
      product_amount: priceFormat(product_amount, true),
      return_charge: priceFormat(return_charge, true),
      formValues: formValues,
    });
  };

  handleReturnMaterial = (val, key) => {
    let { formValues, actionProductIndex } = this.state;
    formValues.products[actionProductIndex].materials[0][key] = val;
    this.setState({
      formValues: formValues,
    });
  };

  hasReturn = () => {
    let isReturn = false;
    for (let i = 0; i < this.state.return_products.length; i++) {
      if (this.state.return_products[i].is_return) {
        isReturn = true;
        break;
      }
    }
    return isReturn;
  };

  setOpen = (id) => {
    let view_open = this.state.view_open;
    view_open[id] = !this.checkOpen(id);
    this.setState({
      view_open: view_open,
    });
  };

  checkOpen = (id) => {
    let view_open = this.state.view_open;
    return id in view_open && view_open[id] ? true : false;
  };

  isMaterialFormDisabled = () => {
    const products =
      (this.state.formValues && this.state.formValues.products) || [];
    if (
      products.length == 0 &&
      !this.state.productFormValues.size_id &&
      this.state.productFormValues.product_type != "material"
    ) {
      return true;
    } else {
      return false;
    }
  };

  handlePurchasTypeChange = (event) => {
    this.updateFormValues(event.target.value, "type");
    this.updateFormValues([], "products");
    this.setState(
      {
        ...this.getDefaultProductFormData(),
      },
      () => {
        this.handleCalculateMainPrice();
      },
    );
  };

  handleAdvance = (e) => {
    this.setState(
      {
        formValues: {
          ...this.state.formValues,
          pay_from_advance: e.target.checked,
        },
      },
      () => {
        this.handleCalculateMainPrice();
      },
    );
  };

  getMaterialPurity = (arr, id, purity_name) => {
    if (!isEmpty(purity_name)) {
      return `(${purity_name})`;
    }
    let m = _.filter(arr, { id: id });
    if (m.length) {
      return `(${m[0].name})`;
    } else {
      return "";
    }
  };

  // Inside your component class, add this method
  handleCertificateChange = debounce((event) => {
    this.handleProductFormDefaultChange(event, "certificate_no");
  }, 1000);

  handleMaterialChange = () => {
    //productFormValues.materials
  };

  render() {
    const {
      formValues,
      formErrors,
      productFormValues,
      productFormErrors,
      materialFormErrors,
      submitting,
      actionProductIndex,
      return_sale_data,
      formData,
    } = this.state;

    // Ensure products are available - use formValues.products, fallback to formData.products
    const rawProducts =
      (formValues && formValues.products) || (formData && formData.products) || [];
    const products = rawProducts.filter((p) => {
      if (!p) return false;
      return !this.isLocallyDeleted(p);
    });

    // Debug logging to understand data flow
    console.log("=== RENDER DEBUG ===");
    console.log("formData:", formData);
    console.log("formValues:", formValues);
    console.log("formValues.products:", formValues.products);
    console.log("computed products:", products);
    console.log("products.length:", products.length);

    const actionProduct =
      products && products.length ? products[actionProductIndex] : null;
    console.log("products.length : ------", products.length);
    //console.log("QR code data : ------", this.state.qrScanner);
    //console.log("productFormValues.materials", productFormValues.materials);
    let total_report_charge_amount = 0;
    let total_report_charge_tax_amount = 0;
    let total_report_charge_amount_after_tax = 0;
    if (formValues && formValues.sale) {
      total_report_charge_amount =
        parseFloat(formValues.sale.report_qty) *
        parseFloat(formValues.sale.report_charge);
      total_report_charge_tax_amount =
        (total_report_charge_amount * formValues.sale.report_tax_percentage) /
        100;
      total_report_charge_amount_after_tax =
        total_report_charge_amount + total_report_charge_tax_amount;
    }

    /* let groupedMaterials = {};
    if(productFormValues.product_type != "material" && productFormValues.materials.length > 0){
      //this.handleMaterialChange();
      let initialSelectedProductMaterial = [];
      
      productFormValues.materials.forEach((material, index) => {
        if (!groupedMaterials[material.group]) {
          groupedMaterials[material.group] = [];
          initialSelectedProductMaterial.push(material);
        }
        groupedMaterials[material.group].push(material);
      });
      console.log("Grouped Materials: ", groupedMaterials);
      console.log("Initial Selected Product Material: ", initialSelectedProductMaterial);
      console.log("Object.values(groupedMaterials): ", Object.values(groupedMaterials));
      if(!this.state.selectedProductMaterial){
        this.setState({
          selectedProductMaterial: initialSelectedProductMaterial
        });
      }
    }

    this.updateProductFormValues(
                            newValue ? newValue.id : "",
                            "material_id"
                          ); */
    // console.log("productFormValues.materials: ", productFormValues.materials);
    // console.log("material_groups : ", productFormValues.material_groups);
    // console.log("grp_materials: ", productFormValues.grp_materials);
    // console.log("selected_grp_materials: ", productFormValues.selected_grp_materials);
    // console.log("productFormValues.product_type != 'material' && productFormValues.materials.length > 0 && productFormValues.material_groups && productFormValues.material_groups.length > 0 : ", (productFormValues.product_type != "material" && productFormValues.materials.length > 0 && productFormValues.material_groups && productFormValues.material_groups.length > 0 ));

    // if(productFormValues.selected_grp_materials){
    //   console.log("here----------------------------",Array.from(productFormValues.selected_grp_materials));
    //   Array.from(productFormValues.selected_grp_materials).map((item, index) => {
    //     console.log("material group item: ", item, index);
    //   });
    // }

    return (
      <Box sx={{ flexGrow: 1, m: 0.5 }} className="ratn-dialog-inner">
        {return_sale_data ? (
          <Grid item xs={12} md={12} className="create-input">
            <Accordion className="rtn_accordion">
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                aria-controls="panel1a-content"
                id="panel1a-header"
              >
                <Typography>
                  Return Sale # {return_sale_data.invoice_number} |{" "}
                  {`${return_sale_data.user_name}, ${return_sale_data.user_mobile}`}{" "}
                  | {return_sale_data.return_date}
                </Typography>
              </AccordionSummary>
            </Accordion>
          </Grid>
        ) : null}
        <Grid container spacing={2} className="tax-input loans_view p_view">
          {!this.state.isCreateFrom ? (
            <Grid
              item
              xs={!formValues.supplier_id ? 12 : 12}
              md={!formValues.supplier_id ? 4 : 2}
              className="create-input"
            >
              <TextField
                label="Supplier"
                variant="outlined"
                fullWidth
                value={this.state.supplier_details.name}
                disabled
                InputProps={{
                  className: "non_disable_text",
                }}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          ) : (
            <Grid
              item
              xs={!formValues.supplier_id ? 6 : 6}
              md={!formValues.supplier_id ? 4 : 4}
              className="create-input"
            >
              <FormControl fullWidth error={formErrors.supplier_id}>
                <InputLabel>Supplier</InputLabel>
                <Select
                  className="input-inner non_disable_text"
                  value={formValues.supplier_id}
                  fullWidth
                  label="Supplier"
                  onChange={this.handleSupplierChange}
                  disabled={
                    !this.state.isCreateFrom ||
                    (!isEmpty(this.props.query.get("purchase_on_approve"))
                      ? true
                      : false)
                  }
                >
                  <MenuItem value=""></MenuItem>
                  {this.state.supplierList.map((item, index) => {
                    return (
                      <MenuItem value={item.id} key={index}>
                        {item.name}{" "}
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>
            </Grid>
          )}
          {!this.state.isCreateFrom ? (
            <>
              <Grid item xs={12} md={2} className="create-input">
                <TextField
                  label="Added By"
                  variant="outlined"
                  fullWidth
                  value={this.props.formData.added_by_details?.user_name}
                  disabled
                  InputProps={{
                    className: "non_disable_text",
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </>
          ) : (
            <></>
          )}

          {formValues.supplier_id ? (
            <>
              <Grid item xs={6} md={2} className="create-input">
                <TextField
                  label="Owner Name"
                  variant="outlined"
                  fullWidth
                  value={this.state.supplier_details.name}
                  disabled
                  InputProps={{
                    className: "non_disable_text",
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={6} md={2} className="create-input">
                <TextField
                  label="GST Number"
                  variant="outlined"
                  fullWidth
                  value={this.state.supplier_details.gst}
                  disabled
                  InputProps={{
                    className: "non_disable_text",
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={6} md={2} className="create-input">
                <TextField
                  label="Mobile Number"
                  variant="outlined"
                  fullWidth
                  value={this.state.supplier_details.mobile}
                  disabled
                  InputProps={{
                    className: "non_disable_text",
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </>
          ) : null}
          {!this.state.isReturnForm ? (
            <Grid item xs={6} md={2}>
              <FormControl>
                <InputLabel>Purchase Type</InputLabel>
                <Select
                  className="input-inner non_disable_text"
                  value={this.getPurchaseType()}
                  fullWidth
                  label="Purchase Type"
                  onChange={this.handlePurchasTypeChange}
                  disabled={!this.state.isCreateFrom}
                  endAdornment={
                    this.isApprovedEdit() ? null : (
                    <InputAdornment position="end">
                      <Tooltip
                        title={
                          !this.state.isCreateFrom
                            ? `Add new ${this.getPurchaseType() === "material" ? "Material" : "Product"} to this purchase`
                            : "Add new item"
                        }
                        arrow
                      >
                        <Button
                          size="small"
                          variant="contained"
                          color="warning"
                          onClick={this.handleAddNewProduct}
                          sx={{
                            minWidth: "auto",
                            px: 1,
                            height: "28px",
                            fontSize: "0.75rem",
                          }}
                        >
                          Add
                        </Button>
                      </Tooltip>
                    </InputAdornment>
                    )
                  }
                >
                  <MenuItem value="product">Product</MenuItem>
                  <MenuItem value="material">Material</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          ) : null}
          {!formValues.supplier_id ? (
            <Grid item xs={6} md={2} className="create-input">
              <Box sx={{ display: "flex", alignItems: "center" }}>
                <TextField
                  label="Invoice Number"
                  variant="outlined"
                  fullWidth
                  value={formValues.invoice_number}
                  onChange={(event) =>
                    this.handleDefaultChange(event, "invoice_number")
                  }
                  disabled={!this.state.isCreateFrom}
                  InputLabelProps={{ shrink: true }}
                  sx={{ mr: 1 }}
                />
              </Box>
            </Grid>
          ) : null}

          <Grid
            item
            xs={!formValues.supplier_id ? 6 : 6}
            md={!formValues.supplier_id ? 2 : 2}
            className="p-invoice-date create-input"
          >
            <TextField
              label="Invoice Date"
              variant="outlined"
              fullWidth
              value={formValues.invoice_date || ""}
              disabled
              InputLabelProps={{ shrink: true }}
              InputProps={{
                className: "non_disable_text",
              }}
            />
          </Grid>

          {formValues.supplier_id ? (
            <>
              <Grid item xs={6} md={2} className="create-input">
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <TextField
                    label="Invoice Number"
                    variant="outlined"
                    fullWidth
                    value={formValues.invoice_number}
                    onChange={(event) =>
                      this.handleDefaultChange(event, "invoice_number")
                    }
                    disabled={!this.state.isCreateFrom}
                    InputProps={{
                      className: "non_disable_text",
                    }}
                    InputLabelProps={{ shrink: true }}
                    sx={{ mr: 1 }}
                  />
                </Box>
              </Grid>
              <Grid item xs={12} md={4} className="create-input">
                <TextField
                  label="Full Address"
                  variant="outlined"
                  fullWidth
                  value={this.state.supplier_details.address}
                  disabled
                  InputProps={{
                    className: "non_disable_text",
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={6} md={2} className="create-input">
                <TextField
                  label="City"
                  variant="outlined"
                  fullWidth
                  value={this.state.supplier_details.city}
                  disabled
                  InputProps={{
                    className: "non_disable_text",
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={6} md={2} className="create-input">
                <TextField
                  label="PinCode"
                  variant="outlined"
                  fullWidth
                  value={this.state.supplier_details.pincode}
                  disabled
                  InputProps={{
                    className: "non_disable_text",
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </>
          ) : null}
        </Grid>
        <Grid container spacing={2} className="loans_view tax-input">
          <Grid item xs={12} md={12} className="p-add-product create-input">
            <h3
              className="p_heading_list mb-0 mt-0"
              style={{ position: "relative" }}
            >
              <span className="purchase_p_title " style={{ marginTop: "16px" }}>
                Purchase{" "}
                {formValues.type == "product" ? "Products" : "Materials"}
              </span>
            </h3>

            {}
            {this.state.productDialog ? (
              <Box sx={{ flexGrow: 1, m: 0.5 }} ref={this.productFormRef}>
                <Grid
                  container
                  spacing={2}
                  className="loans_view tax-input p_view"
                >
                  <Grid item xs={6} md={2}>
                    <FormControl
                      fullWidth
                      error={productFormErrors.category_id}
                    >
                      <InputLabel>Category</InputLabel>
                      <Select
                        value={productFormValues.category_id}
                        label="Category"
                        onChange={this.handleCategoryChange}
                        defaultValue=""
                      >
                        <MenuItem value=""></MenuItem>
                        {this.state.categoryList.map((item, index) => (
                          <MenuItem value={item.id} key={index}>
                            {item.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6} md={2}>
                    <FormControl
                      fullWidth
                      error={productFormErrors.sub_category_id}
                    >
                      <InputLabel>Sub Category</InputLabel>
                      <Select
                        value={productFormValues.sub_category_id}
                        label="Sub Category"
                        onChange={this.handleSubCategoryChange}
                        defaultValue=""
                      >
                        <MenuItem value=""></MenuItem>
                        {this.state.subCategoryList.map((item, index) => (
                          <MenuItem value={item.id} key={index}>
                            {item.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid
                    className="d-flex ml-2 "
                    item
                    xs={productFormValues.product_type == "in_house" ? 12 : 12}
                    md={
                      productFormValues.product_type == "in_house" ? 2.5 : 2.5
                    }
                  >
                    {/*<FormControl fullWidth error={productFormErrors.product_id}>
                                            <InputLabel>Product</InputLabel>
                                            <Select
                                                value={productFormValues.product_id}
                                                label="Product"
                                                onChange={this.handleProductChange}
                                                defaultValue=""
                                            >
                                                <MenuItem value=""></MenuItem>
                                                {
                                                    this.state.productList.map((item, index) => (
                                                        <MenuItem value={item.id} key={index}>{item.name} | {item.product_code}</MenuItem>
                                                    ))
                                                }
                                            </Select>
                                        </FormControl>*/}

                    {this.state.editingIndex !== null ? (
                      <TextField
                        label={
                          productFormValues.product_type == "material"
                            ? "Material"
                            : "Product"
                        }
                        value={productFormValues.product_name || ""}
                        fullWidth
                        disabled
                      />
                    ) : formValues.type == "product" ? (
                      <Autocomplete
                        className="autocomplete-selectbox"
                        fullWidth
                        options={this.state.productList}
                        loading={this.state.productListLoading}
                        loadingText={
                          <CircularProgress size={20} color="inherit" />
                        }
                        autoHighlight
                        getOptionLabel={(option) =>
                          option.name + " | " + option.product_code
                        }
                        renderOption={(props, option) => (
                          <li {...props} key={option.id}>
                            {option.name + " | " + option.product_code}
                          </li>
                        )}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Product"
                            inputProps={{
                              ...params.inputProps,
                              autoComplete: "new-password",
                            }}
                            InputProps={{
                              ...params.InputProps,
                              endAdornment: (
                                <>
                                  {this.state.productListLoading ? (
                                    <CircularProgress
                                      color="inherit"
                                      size={16}
                                    />
                                  ) : null}
                                  {params.InputProps.endAdornment}
                                </>
                              ),
                            }}
                            fullWidth
                            error={productFormErrors.product_id}
                          />
                        )}
                        onChange={(event, newValue) => {
                          this.handleProductChange(
                            event,
                            newValue ? newValue.id : "",
                            this.state.productList,
                          );
                        }}
                      />
                    ) : (
                      <Autocomplete
                        className="autocomplete-selectbox"
                        fullWidth
                        options={this.state.materialList}
                        autoHighlight
                        getOptionLabel={(option) => option.name}
                        renderOption={(props, option) => (
                          <li {...props} key={option.id}>
                            {option.name}
                          </li>
                        )}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Material"
                            inputProps={{
                              ...params.inputProps,
                              autoComplete: "new-password",
                            }}
                            fullWidth
                            error={productFormErrors.material_id}
                          />
                        )}
                        onChange={(event, newValue) => {
                          this.updateProductFormValues(
                            newValue ? newValue.id : "",
                            "material_id",
                          );
                        }}
                      />
                    )}
                  </Grid>
                  <Grid item className="me-3">
                    {formValues.type == "product"
                      ? this.state?.productList?.map((items, index) => {
                          {
                            /* console.log("items.product--------", items.name);
                          console.log(
                            "this.state.product from value--------",
                            this.state?.productFormValues?.product_name
                          ); */
                          }
                          if (
                            items.name ==
                            this.state?.productFormValues.product_name
                          ) {
                            return (
                              <div className="ml-3">
                                <img
                                  className=" rounded"
                                  src={items.default_image}
                                  width={70}
                                  height={70}
                                />
                              </div>
                            );
                          }
                        })
                      : null}
                  </Grid>
                  {this.state.productFormValues.product_id != "" ? (
                    <>
                      <Grid item>
                        <ImageUploading
                          multiple
                          value={this.state.current_image}
                          onChange={this.onChangeCurrent_image}
                          maxNumber={1}
                          dataURLKey="data_url"
                          acceptType={["jpg", "jpeg", "png"]}
                        >
                          {({
                            imageList,
                            onImageUpload,
                            onImageUpdate,
                            onImageRemove,
                            isDragging,
                            dragProps,
                          }) => (
                            // write your building UI
                            <div className="upload__image-wrapper">
                              {imageList.map((image, index) => (
                                <div
                                  key={index}
                                  className="image-item position-relative"
                                >
                                  <img
                                    src={image.data_url}
                                    alt="this is uploade image "
                                    width="100"
                                    className="rounded object-fit-cover"
                                    onClick={() => onImageUpdate(index)}
                                  />
                                  <i
                                    class="bi bi-x-circle-fill fs-3 text-danger position-absolute"
                                    style={{ left: "4px" }}
                                    onClick={() => onImageRemove(index)}
                                  ></i>
                                </div>
                              ))}
                              {imageList.length == 0 ? (
                                <button
                                  style={
                                    isDragging
                                      ? {
                                          color: "red",
                                          width: "150px",
                                          height: "120px",
                                        }
                                      : null
                                  }
                                  className="border-1 shadow border-seconadry rounded"
                                  onClick={onImageUpload}
                                  {...dragProps}
                                >
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="60"
                                    height="60"
                                    fill="currentColor"
                                    class="bi bi-card-image"
                                    viewBox="0 0 16 16"
                                  >
                                    <path d="M6.002 5.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0" />
                                    <path d="M1.5 2A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 2zm13 1a.5.5 0 0 1 .5.5v6l-3.775-1.947a.5.5 0 0 0-.577.093l-3.71 3.71-2.66-1.772a.5.5 0 0 0-.63.062L1.002 12v.54L1 12.5v-9a.5.5 0 0 1 .5-.5z" />
                                  </svg>
                                </button>
                              ) : null}
                            </div>
                          )}
                        </ImageUploading>
                      </Grid>
                      <Grid
                        item
                        xs={
                          productFormValues.product_type == "in_house" ? 2 : 2
                        }
                        style={{ maxWidth: "fit-content " }}
                      >
                        <FormControl error={productFormErrors.size_id}>
                          <InputLabel>Size</InputLabel>
                          <Select
                            style={{ width: "100px" }}
                            value={productFormValues.size_id}
                            label="Size"
                            onChange={this.handleSizeChange}
                            defaultValue=""
                          >
                            <MenuItem value=""></MenuItem>
                            {this.state.sizeList.map((item, index) => (
                              <MenuItem value={item.id} key={index}>
                                {item.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>
                    </>
                  ) : null}
                  {productFormValues.product_type !=
                  "material" /* || formValues.type == "material"*/ ? (
                    <>
                      {productFormValues.product_type != "material" &&
                      formValues.type != "material" &&
                      productFormValues.has_certificate ? (
                        <Grid item xs={12} md={2.5}>
                          <TextField
                            label="Certificate Number"
                            variant="outlined"
                            fullWidth
                            value={productFormValues.certificate_no}
                            disabled={this.state.scannedFields.certificate_no}
                            onChange={(event) => {
                              // Update the input value immediately for UI responsiveness
                              this.setState((prevState) => ({
                                productFormValues: {
                                  ...prevState.productFormValues,
                                  certificate_no: event.target.value.trim(),
                                },
                              }));
                              // Call the debounced function for API/processing
                              this.handleCertificateChange(event);
                            }}
                            error={productFormErrors.certificate_no}
                            InputProps={{
                              endAdornment: (
                                <InputAdornment position="end">
                                  {this.state.scannedFields.certificate_no ? (
                                    <>
                                      <Button
                                        variant=""
                                        className="add-button purchase_add_p"
                                        color="primary"
                                        onClick={() =>
                                          this.handleEditScannedField(
                                            "certificate_no",
                                          )
                                        }
                                        style={{
                                          width: "40px",
                                          height: "40px",
                                          marginRight: 6,
                                          padding: 0,
                                          minWidth: 0,
                                        }}
                                        title="Edit certificate / link"
                                      >
                                        <Edit sx={{ color: "#1976d2" }} />
                                      </Button>
                                      <Button
                                        variant=""
                                        className="add-button purchase_add_p"
                                        color="primary"
                                        onClick={this.handleRetryQRScanner}
                                        style={{
                                          width: "40px",
                                          height: "40px",
                                          padding: 0,
                                          minWidth: 0,
                                        }}
                                        title="Rescan QR code"
                                      >
                                        <QrCodeScanner
                                          sx={{ color: "#1976d2" }}
                                        />
                                      </Button>
                                    </>
                                  ) : (
                                    <Button
                                      variant=""
                                      className="add-button purchase_add_p"
                                      color="primary"
                                      onClick={this.handleOpenQRScanner}
                                      style={{
                                        width: "40px",
                                        height: "40px",
                                        padding: 0,
                                        minWidth: 0,
                                      }}
                                      title="Scan QR code"
                                    >
                                      <QrCodeScanner
                                        sx={{ color: "#1976d2" }}
                                      />
                                    </Button>
                                  )}
                                </InputAdornment>
                              ),
                            }}
                          />
                        </Grid>
                      ) : null}
                    </>
                  ) : null}
                  {/*{
                                            this.isSuperAdmin ?
                                                <Grid item xs={12} md={2}>
                                                    <FormControl fullWidth error={productFormErrors.worker_id}>
                                                        <InputLabel>Worker</InputLabel>
                                                        <Select
                                                            value={productFormValues.worker_id}
                                                            label="Worker"
                                                            onChange={this.handleWorkerChange}
                                                            defaultValue=""
                                                        >
                                                            <MenuItem value=""></MenuItem>
                                                            {
                                                                this.state.workerList.map((item, index) => (
                                                                    <MenuItem value={item.id} key={index}>{item.name}</MenuItem>
                                                                ))
                                                            }
                                                        </Select>
                                                    </FormControl>
                                                </Grid>
                                                : null
                                        }*/}
                </Grid>
                <Grid container spacing={2} className="loans_view tax-input">
                  <Grid item xs={12} md={12} className="border-radius-0">
                    <TableContainer component={Paper}>
                      <Table
                        sx={{ minWidth: 650 }}
                        aria-label="simple table"
                        className="ratn-table-add-wrapper"
                      >
                        <TableHead className="ratn-table-header">
                          <TableRow>
                            <TableCell sx={{ width: "170px" }}>
                              Material Name
                            </TableCell>
                            <TableCell>Purity</TableCell>
                            <TableCell>Quantity</TableCell>
                            <TableCell>Total Weight</TableCell>
                            {productFormValues.product_type == "material" ? (
                              <TableCell>Pakka</TableCell>
                            ) : (
                              ""
                            )}
                            <TableCell>Unit</TableCell>
                            <TableCell>Rate</TableCell>
                            <TableCell>Amount</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody className="p-invoice-date">
                          {productFormValues.product_type != "material" &&
                          productFormValues.materials.length > 0 &&
                          productFormValues.material_groups &&
                          productFormValues.material_groups.length > 0 ? (
                            <>
                              {
                                //productFormValues.material_groups && productFormValues.material_groups.map((grpName, index) => {
                                productFormValues.materials &&
                                  productFormValues.materials.map(
                                    (item, index) => {
                                      let materialIndex =
                                        productFormValues.materials.findIndex(
                                          (mat) =>
                                            mat.material_id ==
                                              item.material_id &&
                                            mat.group == item.group,
                                        );
                                      let grpName = "grp_" + item.group;
                                      return (
                                        <React.Fragment
                                          key={`materialGrp-${index}`}
                                        >
                                          {console.log(
                                            "materialGrp : item : ",
                                            item,
                                          )}
                                          <TableRow>
                                            <TableCell
                                              colSpan={8}
                                              sx={{
                                                backgroundColor: "#f0f0f0",
                                                fontWeight: "bold",
                                              }}
                                            >
                                              Group {item.group}
                                            </TableCell>
                                          </TableRow>
                                          {/* {materialObj.map((item, index) => ( */}
                                          <TableRow key={materialIndex}>
                                            <TableCell>
                                              {item.material_name}
                                            </TableCell>
                                            <TableCell
                                              style={{ minWidth: "150px" }}
                                            >
                                              <FormControl
                                                fullWidth
                                                error={
                                                  materialFormErrors[
                                                    materialIndex
                                                  ]?.material_id
                                                }
                                              >
                                                <InputLabel>
                                                  Material
                                                </InputLabel>
                                                <Select
                                                  value={item.material_id}
                                                  label="Material"
                                                  onChange={(event) =>
                                                    /* this.handleMaterialFormChange(
                                                    event,
                                                    index,  
                                                    "grp_material"
                                                  ) */
                                                    this.updateProductFormValues(
                                                      grpName +
                                                        "#" +
                                                        event.target.value,
                                                      "grp_material_selected",
                                                    )
                                                  }
                                                  defaultValue=""
                                                  disabled={this.isMaterialFormDisabled()}
                                                >
                                                  <MenuItem value=""></MenuItem>
                                                  {productFormValues
                                                    .grp_materials[grpName] &&
                                                    productFormValues.grp_materials[
                                                      grpName
                                                    ].map((itm, index) => (
                                                      <MenuItem
                                                        value={itm.material_id}
                                                        key={index}
                                                      >
                                                        {itm.material_name}{" "}
                                                      </MenuItem>
                                                    ))}
                                                </Select>
                                              </FormControl>
                                            </TableCell>
                                            <TableCell
                                              style={{ minWidth: "150px" }}
                                            >
                                              <FormControl
                                                fullWidth
                                                error={
                                                  materialFormErrors[
                                                    materialIndex
                                                  ]?.purity_id
                                                }
                                              >
                                                <InputLabel>Purity</InputLabel>
                                                <Select
                                                  value={item.purity_id}
                                                  label="Purity"
                                                  onChange={(event) =>
                                                    this.handleMaterialFormChange(
                                                      event,
                                                      materialIndex,
                                                      "purity_id",
                                                    )
                                                  }
                                                  defaultValue=""
                                                  disabled={this.isMaterialFormDisabled()}
                                                >
                                                  <MenuItem value=""></MenuItem>
                                                  {console.log(
                                                    "item here : ",
                                                    item,
                                                    item.purities,
                                                  )}
                                                  {item.purities.map(
                                                    (item, index) => (
                                                      <MenuItem
                                                        value={item.id}
                                                        key={index}
                                                      >
                                                        {item.name}{" "}
                                                        {item.mrp_display ? (
                                                          <>
                                                            (
                                                            {displayAmount(
                                                              item.mrp_display,
                                                            )}{" "}
                                                            / {item.unit_name})
                                                          </>
                                                        ) : (
                                                          ""
                                                        )}{" "}
                                                        {item.value != ""
                                                          ? item.value + "%"
                                                          : ""}
                                                      </MenuItem>
                                                    ),
                                                  )}
                                                </Select>
                                              </FormControl>
                                            </TableCell>
                                            <TableCell>
                                              <TextField
                                                label="Quantity"
                                                variant="outlined"
                                                fullWidth
                                                value={item.quantity}
                                                onInput={(e) =>
                                                  validateInteger(e)
                                                }
                                                onChange={(event) =>
                                                  this.handleMaterialFormChange(
                                                    event,
                                                    materialIndex,
                                                    "quantity",
                                                  )
                                                }
                                                error={
                                                  materialFormErrors[
                                                    materialIndex
                                                  ]?.quantity
                                                }
                                                disabled={this.isMaterialFormDisabled()}
                                              />
                                            </TableCell>
                                            <TableCell>
                                              <TextField
                                                label="Total Weight"
                                                variant="outlined"
                                                fullWidth
                                                value={item.weight}
                                                onInput={(e) =>
                                                  validateNumber(e)
                                                }
                                                onChange={(event) =>
                                                  this.handleMaterialFormChange(
                                                    event,
                                                    materialIndex,
                                                    "weight",
                                                  )
                                                }
                                                onBlur={
                                                  materialIndex === 0
                                                    ? this.handleGoldWeightBlur
                                                    : undefined
                                                }
                                                error={
                                                  materialFormErrors[
                                                    materialIndex
                                                  ]?.weight
                                                }
                                                disabled={this.isMaterialFormDisabled()}
                                              />
                                            </TableCell>
                                            {productFormValues.product_type ==
                                            "material" ? (
                                              <TableCell>
                                                <TextField
                                                  label="Pakka"
                                                  variant="outlined"
                                                  fullWidth
                                                  onInput={(e) =>
                                                    validateNumber(e)
                                                  }
                                                  value={item.pakka_weight}
                                                  onChange={(event) =>
                                                    this.handleMaterialFormChange(
                                                      event,
                                                      materialIndex,
                                                      "pakka_weight",
                                                    )
                                                  }
                                                  error={
                                                    materialFormErrors[
                                                      materialIndex
                                                    ]?.pakka_weight
                                                  }
                                                  disabled={this.isMaterialFormDisabled()}
                                                />
                                              </TableCell>
                                            ) : (
                                              ""
                                            )}
                                            <TableCell
                                              style={{ minWidth: "150px" }}
                                            >
                                              <FormControl
                                                fullWidth
                                                error={
                                                  materialFormErrors[
                                                    materialIndex
                                                  ]?.unit_id
                                                }
                                              >
                                                <InputLabel>Unit</InputLabel>
                                                <Select
                                                  value={item.unit_id}
                                                  label="Purity"
                                                  onChange={(event) =>
                                                    this.handleMaterialFormChange(
                                                      event,
                                                      materialIndex,
                                                      "unit_id",
                                                    )
                                                  }
                                                  defaultValue=""
                                                  disabled={this.isMaterialFormDisabled()}
                                                >
                                                  <MenuItem value=""></MenuItem>
                                                  {this.state.unitList.map(
                                                    (item, index) => (
                                                      <MenuItem
                                                        value={item.id}
                                                        key={index}
                                                      >
                                                        {item.name}
                                                      </MenuItem>
                                                    ),
                                                  )}
                                                </Select>
                                              </FormControl>
                                            </TableCell>
                                            <TableCell>
                                              <TextField
                                                label="Rate"
                                                variant="outlined"
                                                fullWidth
                                                onInput={(e) =>
                                                  validateNumber(e)
                                                }
                                                value={item.rate}
                                                onChange={(event) =>
                                                  this.handleMaterialFormChange(
                                                    event,
                                                    materialIndex,
                                                    "rate",
                                                  )
                                                }
                                                InputProps={{
                                                  startAdornment: (
                                                    <InputAdornment position="start">
                                                      ₹
                                                    </InputAdornment>
                                                  ),
                                                }}
                                                error={
                                                  materialFormErrors[
                                                    materialIndex
                                                  ]?.rate
                                                }
                                                disabled={this.isMaterialFormDisabled()}
                                              />
                                            </TableCell>
                                            <TableCell>
                                              <TextField
                                                label="Amount"
                                                variant="outlined"
                                                fullWidth
                                                value={item.amount}
                                                disabled
                                                error={
                                                  materialFormErrors[
                                                    materialIndex
                                                  ]?.amount
                                                }
                                                InputProps={{
                                                  startAdornment: (
                                                    <InputAdornment position="start">
                                                      ₹
                                                    </InputAdornment>
                                                  ),
                                                }}
                                              />
                                            </TableCell>
                                          </TableRow>
                                          {/* ))} */}
                                        </React.Fragment>
                                      );
                                    },
                                  )
                                // })
                              }
                            </>
                          ) : (
                            <>
                              {productFormValues.materials.map(
                                (item, index) => (
                                  <TableRow key={index}>
                                    <TableCell>{item.material_name}</TableCell>
                                    <TableCell style={{ minWidth: "150px" }}>
                                      <FormControl
                                        fullWidth
                                        error={
                                          materialFormErrors[index].purity_id
                                        }
                                      >
                                        <InputLabel>Purity</InputLabel>
                                        <Select
                                          value={item.purity_id}
                                          label="Purity"
                                          onChange={(event) =>
                                            this.handleMaterialFormChange(
                                              event,
                                              index,
                                              "purity_id",
                                            )
                                          }
                                          defaultValue=""
                                          disabled={this.isMaterialFormDisabled()}
                                        >
                                          <MenuItem value=""></MenuItem>
                                          {item.purities.map((item, index) => (
                                            <MenuItem
                                              value={item.id}
                                              key={index}
                                            >
                                              {item.name}{" "}
                                              {item.mrp_display ? (
                                                <>
                                                  (
                                                  {displayAmount(
                                                    item.mrp_display,
                                                  )}{" "}
                                                  / {item.unit_name})
                                                </>
                                              ) : (
                                                ""
                                              )}{" "}
                                              {item.value != ""
                                                ? item.value + "%"
                                                : ""}
                                            </MenuItem>
                                          ))}
                                        </Select>
                                      </FormControl>
                                    </TableCell>
                                    <TableCell>
                                      <TextField
                                        label="Quantity"
                                        variant="outlined"
                                        fullWidth
                                        onInput={(e) => validateInteger(e)}
                                        value={item.quantity}
                                        onChange={(event) =>
                                          this.handleMaterialFormChange(
                                            event,
                                            index,
                                            "quantity",
                                          )
                                        }
                                        error={
                                          materialFormErrors[index].quantity
                                        }
                                        disabled={this.isMaterialFormDisabled()}
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <TextField
                                        label="Total Weight"
                                        variant="outlined"
                                        fullWidth
                                        onInput={(e) => validateNumber(e)}
                                        value={item.weight}
                                        onChange={(event) =>
                                          this.handleMaterialFormChange(
                                            event,
                                            index,
                                            "weight",
                                          )
                                        }
                                        onBlur={
                                          index === 0
                                            ? this.handleGoldWeightBlur
                                            : undefined
                                        }
                                        error={materialFormErrors[index].weight}
                                        disabled={this.isMaterialFormDisabled()}
                                      />
                                    </TableCell>
                                    {productFormValues.product_type ==
                                    "material" ? (
                                      <TableCell>
                                        <TextField
                                          label="Pakka"
                                          variant="outlined"
                                          fullWidth
                                          onInput={(e) => validateNumber(e)}
                                          value={item.pakka_weight}
                                          onChange={(event) =>
                                            this.handleMaterialFormChange(
                                              event,
                                              index,
                                              "pakka_weight",
                                            )
                                          }
                                          error={
                                            materialFormErrors[index]
                                              .pakka_weight
                                          }
                                          disabled={this.isMaterialFormDisabled()}
                                        />
                                      </TableCell>
                                    ) : (
                                      ""
                                    )}
                                    <TableCell style={{ minWidth: "150px" }}>
                                      <FormControl
                                        fullWidth
                                        error={
                                          materialFormErrors[index].unit_id
                                        }
                                      >
                                        <InputLabel>Unit</InputLabel>
                                        <Select
                                          value={item.unit_id}
                                          label="Purity"
                                          onChange={(event) =>
                                            this.handleMaterialFormChange(
                                              event,
                                              index,
                                              "unit_id",
                                            )
                                          }
                                          defaultValue=""
                                          disabled={this.isMaterialFormDisabled()}
                                        >
                                          <MenuItem value=""></MenuItem>
                                          {this.state.unitList.map(
                                            (item, index) => (
                                              <MenuItem
                                                value={item.id}
                                                key={index}
                                              >
                                                {item.name}
                                              </MenuItem>
                                            ),
                                          )}
                                        </Select>
                                      </FormControl>
                                    </TableCell>
                                    <TableCell>
                                      <TextField
                                        label="Rate"
                                        variant="outlined"
                                        fullWidth
                                        onInput={(e) => validateNumber(e)}
                                        value={item.rate}
                                        onChange={(event) =>
                                          this.handleMaterialFormChange(
                                            event,
                                            index,
                                            "rate",
                                          )
                                        }
                                        InputProps={{
                                          startAdornment: (
                                            <InputAdornment position="start">
                                              ₹
                                            </InputAdornment>
                                          ),
                                        }}
                                        error={materialFormErrors[index].rate}
                                        disabled={this.isMaterialFormDisabled()}
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <TextField
                                        label="Amount"
                                        variant="outlined"
                                        fullWidth
                                        value={item.amount}
                                        disabled
                                        error={materialFormErrors[index].amount}
                                        InputProps={{
                                          startAdornment: (
                                            <InputAdornment position="start">
                                              ₹
                                            </InputAdornment>
                                          ),
                                        }}
                                      />
                                    </TableCell>
                                  </TableRow>
                                ),
                              )}
                            </>
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Grid>
                </Grid>
                <Grid
                  container
                  spacing={2}
                  className="loans_view tax-input p_view"
                >
                  {productFormValues.materials.length > 1 ? (
                    <Grid item xs={12} md={2}>
                      <TextField
                        label="TOT.WT(IN GRAM)"
                        variant="outlined"
                        fullWidth
                        value={productFormValues.total_weight}
                        disabled
                      />
                    </Grid>
                  ) : null}
                  <Grid item xs={12} md={2}>
                    <TextField
                      label="SUB TOTAL"
                      variant="outlined"
                      fullWidth
                      value={productFormValues.sub_price}
                      disabled
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">₹</InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      label="MAKING CHARGE"
                      variant="outlined"
                      fullWidth
                      value={productFormValues.making_charge}
                      onInput={(e) => validateNumber(e)}
                      onChange={(event) =>
                        this.updateProductMakingCharge(event)
                      }
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">₹</InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      label="REP/TRANS/ETC"
                      variant="outlined"
                      fullWidth
                      value={productFormValues.rep}
                      onInput={(e) => validateNumber(e)}
                      onChange={(event) =>
                        this.updateProductFormValues(event.target.value, "rep")
                      }
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">₹</InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  {productFormValues.product_type == "material" &&
                  formValues.type == "material" ? (
                    <>
                      <Grid item xs={12} md={2}>
                        <TextField
                          label="TAX%"
                          variant="outlined"
                          fullWidth
                          onInput={(e) => validateNumber(e)}
                          value={
                            productFormValues.tax_percentage != 0
                              ? productFormValues.tax_percentage
                              : parseFloat(
                                  productFormValues.gst_type == "igst"
                                    ? productFormValues.tax_info
                                      ? productFormValues.tax_info.igst
                                      : "0"
                                    : productFormValues.tax_info
                                      ? productFormValues.tax_info.cgst +
                                        productFormValues.tax_info.sgst
                                      : "0",
                                )
                          }
                          onChange={(event) =>
                            this.updateProductFormValues(
                              event.target.value,
                              "tax_percentage",
                            )
                          }
                          InputProps={{
                            endAdornment: (
                              <InputAdornment position="start">
                                %
                              </InputAdornment>
                            ),
                          }}
                        />
                      </Grid>
                      <Grid item xs={12} md={2}>
                        <TextField
                          label="TAX"
                          variant="outlined"
                          disabled
                          fullWidth
                          value={productFormValues.tax}
                          onChange={(event) =>
                            this.updateProductFormValues(
                              event.target.value,
                              "tax",
                            )
                          }
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                ₹
                              </InputAdornment>
                            ),
                          }}
                        />
                      </Grid>
                    </>
                  ) : (
                    <>
                      <Grid item xs={12} md={2}>
                        <TextField
                          label="TAX"
                          variant="outlined"
                          disabled
                          fullWidth
                          value={productFormValues.tax}
                          onChange={(event) =>
                            this.updateProductFormValues(
                              event.target.value,
                              "tax",
                            )
                          }
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                {productFormValues.gst_type == "igst"
                                  ? productFormValues.tax_info
                                    ? productFormValues.tax_info.igst
                                    : "0"
                                  : productFormValues.tax_info
                                    ? productFormValues.tax_info.cgst +
                                      productFormValues.tax_info.sgst
                                    : "0"}
                                %&nbsp; ₹
                              </InputAdornment>
                            ),
                          }}
                        />
                      </Grid>
                    </>
                  )}

                  <Grid item xs={12} md={2}>
                    <TextField
                      label="TOTAL"
                      variant="outlined"
                      fullWidth
                      value={productFormValues.total}
                      disabled
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">₹</InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={12} style={{ paddingBottom: "15px" }}>
                    <Stack
                      spacing={1}
                      direction="row"
                      className="ratn-footer-buttons"
                      justifyContent="flex-end"
                    >
                      <Button
                        variant="contained"
                        className="conf-button PurshasFormSave"
                        type="button"
                        // disabled={this.saveDisabled()}
                        onClick={this.handleProductSubmit}
                      >
                        {this.state.editingIndex !== null ? "Update" : "Save"}
                      </Button>
                      <Button
                        variant="outlined"
                        className="close-button"
                        onClick={this.handleProductDialogClose}
                      >
                        Cancel
                      </Button>
                    </Stack>
                  </Grid>
                </Grid>
              </Box>
            ) : null}
            <TableContainer
              component={Paper}
              className="ratn-table-wrapper mt-4 purchase-table"
            >
              <Table
                sx={{ minWidth: 650 }}
                aria-label="simple table"
                className="table-bordered"
              >
                <TableHead className="ratn-table-header p_view">
                  <TableRow>
                    {this.state.isReturnForm ? <TableCell></TableCell> : null}
                    <TableCell>#</TableCell>
                    <TableCell>Product Name</TableCell>
                    <TableCell>Source</TableCell>
                    <TableCell>Certificate No</TableCell>
                    <TableCell>Total Weight</TableCell>
                    <TableCell>Size</TableCell>
                    <TableCell>Material Details &</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Making</TableCell>
                    <TableCell>ETC</TableCell>
                    <TableCell>Sub Total</TableCell>
                    <TableCell>Tax</TableCell>
                    <TableCell>Total</TableCell>
                    {!this.state.isReturnForm ? (
                      <TableCell sx={{ width: "100px" }}>Action</TableCell>
                    ) : null}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {products && products.length > 0
                    ? products.map((item, index) => (
                        <React.Fragment key={index}>
                          <TableRow
                            className={
                              "is_return" in item && item.is_return
                                ? "strike_through"
                                : ""
                            }
                          >
                            {this.state.isReturnForm ? (
                              <TableCell>
                                {!item.is_return ? (
                                  <Checkbox
                                    onChange={(e) =>
                                      this.handleCheckBox(e, index)
                                    }
                                    checked={
                                      !!this.state.return_products[index]
                                        ?.is_return
                                    }
                                  />
                                ) : null}

                                {!item.is_return &&
                                item.product_type == "material" &&
                                item.materials[0].return_weight ? (
                                  <IconButton
                                    aria-label="expand row"
                                    size="small"
                                    onClick={() => this.setOpen(item.id)}
                                  >
                                    {this.checkOpen(item.id) ? (
                                      <KeyboardArrowUpIcon />
                                    ) : (
                                      <KeyboardArrowDownIcon />
                                    )}
                                  </IconButton>
                                ) : (
                                  parseNonNullablePickerDate
                                )}
                              </TableCell>
                            ) : null}
                            <TableCell>
                              {index + 1 < 10 ? "0" + (index + 1) : index + 1}
                            </TableCell>
                            <TableCell>{item.product_name}</TableCell>
                            <TableCell>
                              <span
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: "4px",
                                  backgroundColor:
                                    item.source === "edit"
                                      ? "#e3f2fd"
                                      : "#fff3e0",
                                  color:
                                    item.source === "edit"
                                      ? "#1976d2"
                                      : "#f57c00",
                                  fontSize: "12px",
                                  fontWeight: "500",
                                }}
                              >
                                {item.source === "edit" ? "Saved" : "Draft"}
                              </span>
                            </TableCell>
                            <TableCell>
                              {item.certificate_no ? item.certificate_no : "-"}
                            </TableCell>
                            <TableCell>
                              {item.materials.length == 1 ? (
                                <>
                                  {this.state.isReturnForm
                                    ? weightFormat(
                                        parseFloat(
                                          item.materials[0].avl_weight,
                                        ) -
                                          parseFloat(
                                            item.materials[0].return_weight
                                              ? item.materials[0].return_weight
                                              : 0,
                                          ),
                                      ) +
                                      " " +
                                      item.materials[0].unit_name
                                    : weightFormat(item.materials[0].weight) +
                                      " " +
                                      item.materials[0].unit_name}
                                </>
                              ) : (
                                item.total_weight + " Gram"
                              )}
                            </TableCell>
                            <TableCell>
                              {item.size_name ? item.size_name : "-"}
                            </TableCell>
                            <TableCell>
                              {item.materials.map((m, key) =>
                                m.weight != 0 ||
                                (m.quantity != 0 && m.rate != 0) ? (
                                  <p
                                    key={key}
                                    className="purchase-material m-0"
                                    style={{ color: "#000" }}
                                  >
                                    {m.material_name}
                                    {this.getMaterialPurity(
                                      m.purities,
                                      m.purity_id,
                                      m.purity_name,
                                    )}{" "}
                                    &nbsp;{" "}
                                    {this.state.isReturnForm && m.quantity ? (
                                      <>
                                        {m.avl_qty -
                                          parseInt(
                                            m.return_qty ? m.return_qty : 0,
                                          )}{" "}
                                        Qty&nbsp;
                                      </>
                                    ) : null}{" "}
                                    {item.product_type == "material"
                                      ? m.pakka_weight
                                      : m.weight}{" "}
                                    &nbsp; {m.unit_name}
                                    {item.product_type == "material"
                                      ? "(Pakka)"
                                      : ""}{" "}
                                    &nbsp; x &nbsp; {m.rate}
                                  </p>
                                ) : null,
                              )}
                            </TableCell>
                            <TableCell>
                              {item.materials.map((m, key) =>
                                m.amount != 0 ? (
                                  <p
                                    key={key}
                                    className="purchase-material m-0"
                                    style={{ color: "#000" }}
                                  >
                                    = &nbsp; {m.amount}
                                  </p>
                                ) : null,
                              )}
                            </TableCell>
                            <TableCell>
                              {priceFormat(item.making_charge)}
                            </TableCell>
                            <TableCell>{priceFormat(item.rep)}</TableCell>
                            <TableCell>
                              {priceFormat(
                                parseFloat(item.sub_price) +
                                  parseFloat(item.making_charge) +
                                  priceFormat(item.rep),
                              )}
                            </TableCell>
                            <TableCell>{priceFormat(item.tax)}</TableCell>
                            <TableCell>{priceFormat(item.total)}</TableCell>
                            {!this.state.isReturnForm ? (
                              <TableCell sx={{ whiteSpace: "nowrap" }}>
                                {!this.isApprovedEdit() || item.in_stock ? (
                                  <IconButton
                                    color="primary"
                                    aria-label="Edit item"
                                    title="Edit item"
                                    onClick={() => this.handleProductEdit(index)}
                                  >
                                    <EditIcon />
                                  </IconButton>
                                ) : (
                                  <Typography variant="caption" color="text.secondary">
                                    Not in stock
                                  </Typography>
                                )}
                                {!this.isApprovedEdit() ? (
                                  <IconButton
                                    className="del-icon"
                                    color="error"
                                    component="label"
                                    onClick={() =>
                                      this.handleProductDelete(index)
                                    }
                                  >
                                    <CloseIcon />
                                  </IconButton>
                                ) : null}
                              </TableCell>
                            ) : null}
                          </TableRow>
                          {this.state.isReturnForm &&
                          item.materials.length == 1 &&
                          this.checkOpen(item.id) ? (
                            <TableRow className="table-inner-row">
                              <TableCell
                                style={{ paddingBottom: 0, paddingTop: 0 }}
                                colSpan={12}
                              >
                                <Collapse
                                  in={this.checkOpen(item.id)}
                                  timeout="auto"
                                  unmountOnExit
                                >
                                  <Box sx={{ margin: 1 }}>
                                    <Typography
                                      variant="h6"
                                      gutterBottom
                                      component="div"
                                    ></Typography>
                                    <Table size="medium" aria-label="purchases">
                                      <TableHead>
                                        <TableRow className="pur-details-inner-table">
                                          <TableCell>Quantity</TableCell>
                                          <TableCell>Weight</TableCell>
                                          <TableCell>Unit</TableCell>
                                        </TableRow>
                                      </TableHead>
                                      <TableBody className="pur-details-table-body">
                                        <TableRow>
                                          <TableCell scope="row">
                                            {item.materials[0].return_qty}
                                          </TableCell>
                                          <TableCell>
                                            {" "}
                                            {item.materials[0].return_weight}
                                          </TableCell>
                                          <TableCell>
                                            {item.materials[0].unit_name}
                                          </TableCell>
                                        </TableRow>
                                      </TableBody>
                                    </Table>
                                  </Box>
                                </Collapse>
                              </TableCell>
                            </TableRow>
                          ) : null}
                        </React.Fragment>
                      ))
                    : null}
                  {products && products.length > 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={!this.state.isReturnForm ? 8 : 9}
                      ></TableCell>
                      <TableCell>
                        <b>
                          Sub Total
                          <br />
                          {priceFormat(formValues.taxable_amount)}
                        </b>
                      </TableCell>
                      <TableCell>
                        <b>
                          Tax
                          <br />
                          {priceFormat(formValues.tax)}
                        </b>
                      </TableCell>
                      <TableCell colSpan="2">
                        <b>
                          Total Amount
                          <br />
                          {priceFormat(formValues.total_amount)}
                        </b>
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </TableContainer>
          </Grid>
          {formValues.sale && formValues.sale.report_qty > 0 && (
            <Grid
              container
              spacing={gridSpacing}
              className="details-header ratn-pur-wrapper loans_view"
              style={{ marginBottom: "20px" }}
            >
              <Grid item xs={12}>
                <TableContainer component={Paper}>
                  <div className="ratn-table-purchase-wrapper">
                    <Table
                      aria-label="collapsible table"
                      className="invoice_product_list"
                    >
                      <TableHead className="sub-table-header ratn-table-header ">
                        <TableRow>
                          <TableCell sx={{ width: 15 }}></TableCell>

                          <TableCell sx={{ width: 120 }}>
                            Report Charge
                          </TableCell>
                          <TableCell sx={{ width: 40 }}>Total Charge</TableCell>
                          <TableCell sx={{ width: 90 }}>Tax(%)</TableCell>
                          <TableCell sx={{ width: 40 }}>Tax</TableCell>
                          <TableCell sx={{ width: 40 }}>Total Charge</TableCell>
                          <TableCell sx={{ width: 40 }}>Sub Total</TableCell>
                          <TableCell sx={{ width: 40 }}>Total Tax</TableCell>
                          <TableCell sx={{ width: 40 }}>Total</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody className="pur-details-table-body">
                        <TableRow>
                          <TableCell></TableCell>

                          <TableCell>
                            {`${
                              formValues.sale.report_qty
                            } pics x ${displayAmount(
                              formValues.sale.report_charge,
                            )} = `}
                          </TableCell>
                          <TableCell className=" align-items-center">
                            {displayAmount(total_report_charge_amount)}
                          </TableCell>
                          <TableCell className=" align-items-center">
                            {`${priceFormat(
                              formValues.sale.report_tax_percentage,
                            ).toFixed(2)}%`}
                          </TableCell>
                          <TableCell className=" align-items-center">
                            {displayAmount(total_report_charge_tax_amount)}
                          </TableCell>
                          <TableCell className=" align-items-center">
                            {displayAmount(
                              total_report_charge_amount_after_tax,
                            )}
                          </TableCell>
                          <TableCell className=" align-items-center">
                            {displayAmount(formValues.sale.taxable_amount_raw)}
                          </TableCell>
                          <TableCell className=" align-items-center">
                            {displayAmount(formValues.sale.total_tax)}
                          </TableCell>
                          <TableCell className=" align-items-center">
                            {formValues.sale.total_amount}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </TableContainer>
              </Grid>
            </Grid>
          )}
          <>
            <Grid item xs={12} md={8} className="create-input pt-0">
              <Grid
                container
                spacing={2}
                className="mob_responsive_purchase_input"
              >
                <Grid item xs={12} md={12} style={{ paddingTop: "5px" }}>
                  <TextareaAutosize
                    className="description purchase-description"
                    minRows={3}
                    placeholder="Notes"
                    style={{ width: "100%" }}
                    value={formValues.notes}
                    onChange={(event) =>
                      this.handleDefaultChange(event, "notes")
                    }
                  />
                </Grid>
              </Grid>
            </Grid>
            <Grid
              item
              xs={12}
              md={4}
              className="create-input pt-0"
              style={{ paddingRight: "16px" }}
            >
              <Grid
                container
                spacing={2}
                className="mob_responsive_purchase_input"
              >
                {/*<Grid item xs={12}>
                                <TextField
                                    label="Sub Total"
                                    variant="outlined"
                                    fullWidth
                                    value={formValues.taxable_amount}
                                    disabled
                                    InputProps={{
                                        startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                    }}
                                />
                            </Grid>*/}
                {!this.hasReturn() ? (
                  <>
                    {formValues.cgst_tax > 0 ? (
                      <Grid item xs={12} className="pt-5">
                        <Grid container spacing={2} className="display_center">
                          <Grid item xs={12} md={6} className="text-right pt-0">
                            CGST Amount
                          </Grid>
                          <Grid item xs={12} md={6} className="pt-0">
                            <TextField
                              fullWidth
                              value={formValues.cgst_tax}
                              disabled
                              InputProps={{
                                startAdornment: (
                                  <InputAdornment position="start">
                                    ₹
                                  </InputAdornment>
                                ),
                                className: "non_disable_text",
                              }}
                            />
                          </Grid>
                        </Grid>
                      </Grid>
                    ) : null}
                    {formValues.sgst_tax > 0 ? (
                      <Grid item xs={12} md={12} className="pt-5">
                        <Grid container spacing={2} className="display_center">
                          <Grid item xs={12} md={6} className="text-right pt-0">
                            SGST Amount
                          </Grid>
                          <Grid item xs={12} md={6} className="pt-0">
                            <TextField
                              fullWidth
                              value={formValues.sgst_tax}
                              disabled
                              InputProps={{
                                startAdornment: (
                                  <InputAdornment position="start">
                                    ₹
                                  </InputAdornment>
                                ),
                                className: "non_disable_text",
                              }}
                            />
                          </Grid>
                        </Grid>
                      </Grid>
                    ) : null}
                    {formValues.igst_tax > 0 ? (
                      <Grid item xs={12} md={12} className="pt-5">
                        <Grid container spacing={2} className="display_center">
                          <Grid item xs={12} md={6} className="text-right pt-0">
                            IGST Amount
                          </Grid>
                          <Grid item xs={12} md={6} className="pt-0">
                            <TextField
                              className="ft-amount"
                              fullWidth
                              value={formValues.igst_tax}
                              disabled
                              InputProps={{
                                startAdornment: (
                                  <InputAdornment position="start">
                                    ₹
                                  </InputAdornment>
                                ),
                                className: "non_disable_text",
                              }}
                            />
                          </Grid>
                        </Grid>
                      </Grid>
                    ) : null}
                    <Grid item xs={12} md={12} className="pt-5">
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          Tax Amount
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <TextField
                            className="ft-amount"
                            fullWidth
                            value={formValues.tax}
                            disabled
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  ₹
                                </InputAdornment>
                              ),
                              className: "non_disable_text",
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                    <Grid item xs={12} md={12} className="pt-5">
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          Total Amount
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <TextField
                            className="ft-amount"
                            fullWidth
                            value={formValues.total_amount}
                            disabled
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  ₹
                                </InputAdornment>
                              ),
                              className: "non_disable_text",
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                    <Grid item xs={12} md={12} className="pt-5">
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          Cash Discount
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <TextField
                            className="ft-amount"
                            fullWidth
                            value={formValues.discount}
                            onChange={(event) =>
                              this.handleDefaultChange(event, "discount")
                            }
                            disabled={this.state.isReturnForm}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  ₹
                                </InputAdornment>
                              ),
                              className: "non_disable_text",
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                    <Grid item xs={12} md={12} className="pt-5">
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          Total Payable
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <TextField
                            className="ft-amount"
                            fullWidth
                            value={formValues.total_payable}
                            disabled
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  ₹
                                </InputAdornment>
                              ),
                              className: "non_disable_text",
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                    {formValues.advance_amount > 0 ? (
                      <Grid item xs={12} className="pt-5">
                        <Grid
                          container
                          spacing={2}
                          columnSpacing={{ xs: 1, sm: 2, md: 2 }}
                          className="display_center"
                        >
                          <Grid item xs={4} md={6} className="text-right pt-0">
                            <span className="tax-text"> Advance Amount </span>
                          </Grid>
                          <Grid item xs={8} md={6} className="pt-0">
                            <TextField
                              className="ft-amount"
                              fullWidth
                              value={formValues.advance_amount}
                              InputProps={{
                                startAdornment: (
                                  <InputAdornment position="start">
                                    ₹
                                  </InputAdornment>
                                ),
                                className: "non_disable_text",
                                endAdornment: (
                                  <Checkbox
                                    checked={formValues.pay_from_advance}
                                    onChange={this.handleAdvance}
                                  />
                                ),
                                disabled: true,
                              }}
                            />
                          </Grid>
                        </Grid>
                      </Grid>
                    ) : null}
                  </>
                ) : (
                  <>
                    <Grid item xs={12} md={12} className="pt-5">
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          Return Product Amt
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <TextField
                            className="ft-amount"
                            fullWidth
                            value={this.state.product_amount}
                            disabled
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  ₹
                                </InputAdornment>
                              ),
                              className: "non_disable_text",
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                    {formValues.have_return_charge ? (
                      <Grid item xs={12} md={12} className="pt-5">
                        <Grid container spacing={2} className="display_center">
                          <Grid item xs={12} md={6} className="text-right pt-0">
                            Return Charge
                          </Grid>
                          <Grid item xs={12} md={6} className="pt-0">
                            <TextField
                              className="ft-amount"
                              fullWidth
                              value={this.state.return_charge}
                              disabled
                              InputProps={{
                                startAdornment: (
                                  <InputAdornment position="start">
                                    ₹
                                  </InputAdornment>
                                ),
                                className: "non_disable_text",
                              }}
                            />
                          </Grid>
                        </Grid>
                      </Grid>
                    ) : null}
                    <Grid item xs={12} md={12} className="pt-5">
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          <b>Return Amount</b>
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <TextField
                            className="ft-amount"
                            fullWidth
                            value={this.state.return_amount}
                            onChange={(e) =>
                              this.setState({ return_amount: e.target.value })
                            }
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  ₹
                                </InputAdornment>
                              ),
                              className: "non_disable_text",
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                  </>
                )}
                <Grid item xs={12} md={12} className="pt-5">
                  <Grid container spacing={2} className="display_center">
                    <Grid item xs={12} md={6} className="text-right pt-0">
                      Payment Mode
                    </Grid>
                    <Grid item xs={12} md={6} className="pt-0">
                      <FormControl fullWidth className="ft-amount">
                        <Select
                          className="input-inner"
                          value={formValues.payment_mode}
                          fullWidth
                          onChange={(event) =>
                            this.handleDefaultChange(event, "payment_mode")
                          }
                        >
                          <MenuItem value="cash">Cash</MenuItem>
                          <MenuItem
                            value="cheque"
                            disabled={return_sale_data ? true : false}
                          >
                            Cheque
                          </MenuItem>
                          <MenuItem value="imps_neft">
                            BANKING/RTGS/NEFT
                          </MenuItem>
                          <MenuItem value="online">UPI/PhonePe/Gpay</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                  </Grid>
                </Grid>
                {formValues.payment_mode == "imps_neft" ||
                formValues.payment_mode == "upi" ? (
                  <Grid item xs={12} md={12} className="pt-5">
                    <Grid container spacing={2} className="display_center">
                      <Grid item xs={12} md={6} className="text-right pt-0">
                        Transaction No
                      </Grid>
                      <Grid item xs={12} md={6} className="pt-0">
                        <TextField
                          className="ft-amount"
                          fullWidth
                          value={formValues.transaction_no}
                          onChange={(event) =>
                            this.handleDefaultChange(event, "transaction_no")
                          }
                        />
                      </Grid>
                    </Grid>
                  </Grid>
                ) : null}
                {formValues.payment_mode == "cheque" ? (
                  <Grid item xs={12} md={12} className="pt-5">
                    <Grid container spacing={2} className="display_center">
                      <Grid item xs={12} md={6} className="text-right pt-0">
                        Cheque No
                      </Grid>
                      <Grid item xs={12} md={6} className="pt-0">
                        <TextField
                          className="ft-amount"
                          fullWidth
                          value={formValues.cheque_no}
                          onChange={(event) =>
                            this.handleDefaultChange(event, "cheque_no")
                          }
                        />
                      </Grid>
                    </Grid>
                  </Grid>
                ) : null}

                {!this.hasReturn() ? (
                  <>
                    <Grid item xs={12} md={12} className="pt-5">
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          Pay Now
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <TextField
                            className="ft-amount"
                            fullWidth
                            value={formValues.paid_amount}
                            onChange={(event) =>
                              this.handleDefaultChange(event, "paid_amount")
                            }
                            error={formErrors?.paid_amount}
                            disabled={
                              !this.state.isCreateFrom ||
                              (return_sale_data ? true : false)
                            }
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  ₹
                                </InputAdornment>
                              ),
                              className: "non_disable_text",
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                    <Grid item xs={12} md={12} className="pt-5">
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          Due Amount
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <TextField
                            className="ft-amount"
                            fullWidth
                            value={formValues.due_amount}
                            disabled
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  ₹
                                </InputAdornment>
                              ),
                              className: "non_disable_text",
                            }}
                          />
                        </Grid>
                      </Grid>
                    </Grid>
                    <Grid
                      item
                      xs={12}
                      md={12}
                      className="p-invoice-date create-input pt-5"
                    >
                      <Grid container spacing={2} className="display_center">
                        <Grid item xs={12} md={6} className="text-right pt-0">
                          Due Date
                        </Grid>
                        <Grid item xs={12} md={6} className="pt-0">
                          <LocalizationProvider dateAdapter={AdapterDayjs}>
                            <DatePicker
                              className="ft-amount"
                              value={formValues.due_date}
                              fullWidth
                              inputFormat="DD/MM/YYYY"
                              onChange={(newValue) =>
                                this.updateFormValues(newValue, "due_date")
                              }
                              renderInput={(params) => (
                                <TextField
                                  fullWidth
                                  {...params}
                                  error={formErrors.due_date}
                                />
                              )}
                              disabled={!this.state.isCreateFrom}
                            />
                          </LocalizationProvider>
                        </Grid>
                      </Grid>
                    </Grid>
                  </>
                ) : (
                  <Grid
                    item
                    xs={12}
                    md={12}
                    className="p-invoice-date create-input pt-5"
                  >
                    <Grid container spacing={2} className="display_center">
                      <Grid item xs={12} md={6} className="text-right pt-0">
                        Return Date
                      </Grid>
                      <Grid item xs={12} md={6} className="pt-0">
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                          <DatePicker
                            className="ft-amount"
                            value={this.state.return_date}
                            fullWidth
                            inputFormat="DD/MM/YYYY"
                            onChange={(newValue) =>
                              this.setState({ return_date: newValue })
                            }
                            renderInput={(params) => (
                              <TextField fullWidth {...params} />
                            )}
                          />
                        </LocalizationProvider>
                      </Grid>
                    </Grid>
                  </Grid>
                )}
              </Grid>
            </Grid>
            <Grid item xs={12} md={12}>
              {!submitting ? (
                <Stack
                  spacing={1}
                  direction="row"
                  className="ratn-footer-buttons"
                  justifyContent="flex-end"
                  style={{ paddingRight: "16px", paddingBottom: "16px" }}
                >
                  {!this.state.isReturnForm ? (
                    <LoadingButton
                      className="conf-button"
                      variant="contained"
                      type="button"
                      loading={submitting}
                      disabled={submitting}
                      onClick={this.handleSubmit}
                    >
                      {this.props.query.get("purchase_on_approval") == 0
                        ? "Purchase On Approval"
                        : "Submit"}
                    </LoadingButton>
                  ) : (
                    <>
                      {this.state.return_products.length ? (
                        <Button
                          variant="outlined"
                          type="button"
                          className="conf-button"
                          onClick={this.handleReturn}
                        >
                          Return
                        </Button>
                      ) : null}
                    </>
                  )}

                  <Button
                    variant="outlined"
                    className="close-button"
                    onClick={() => this.props.navigate(-1)}
                  >
                    Cancel
                  </Button>
                </Stack>
              ) : (
                <Stack
                  spacing={1}
                  direction="row"
                  className="ratn-footer-buttons"
                  justifyContent="flex-end"
                  style={{ paddingRight: "16px", paddingBottom: "16px" }}
                >
                  <CircularProgress size="30px" />
                </Stack>
              )}
            </Grid>
          </>
        </Grid>

        {/*<Dialog
                    className='ratn-dialog-wrapper'
                    open={this.state.productDialog}
                    onClose={this.handleProductDialogClose}
                    fullWidth
                    maxWidth="lg"
                >
                    <DialogTitle>
                        Add Product
                    </DialogTitle>
                    <DialogContent>
                        <DialogContentText></DialogContentText>
                        <Box sx={{ flexGrow: 1, m: 0.5 }}>
                            <Grid container spacing={2}>
                                <Grid item xs={2}>
                                    <FormControl fullWidth error={productFormErrors.category_id}>
                                        <InputLabel>Category</InputLabel>
                                        <Select
                                            value={productFormValues.category_id}
                                            label="Category"
                                            onChange={this.handleCategoryChange}
                                            defaultValue=""
                                        >
                                            <MenuItem value=""></MenuItem>
                                            {
                                                this.state.categoryList.map((item, index) => (
                                                    <MenuItem value={item.id} key={index}>{item.name}</MenuItem>
                                                ))
                                            }
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={2}>
                                    <FormControl fullWidth error={productFormErrors.sub_category_id}>
                                        <InputLabel>Sub Category</InputLabel>
                                        <Select
                                            value={productFormValues.sub_category_id}
                                            label="Sub Category"
                                            onChange={this.handleSubCategoryChange}
                                            defaultValue=""
                                        >
                                            <MenuItem value=""></MenuItem>
                                            {
                                                this.state.subCategoryList.map((item, index) => (
                                                    <MenuItem value={item.id} key={index}>{item.name}</MenuItem>
                                                ))
                                            }
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={productFormValues.product_type == "in_house" ? 3 : 4}>
                                    <FormControl fullWidth error={productFormErrors.product_id}>
                                        <InputLabel>Product</InputLabel>
                                        <Select
                                            value={productFormValues.product_id}
                                            label="Product"
                                            onChange={this.handleProductChange}
                                            defaultValue=""
                                        >
                                            <MenuItem value=""></MenuItem>
                                            {
                                                this.state.productList.map((item, index) => (
                                                    <MenuItem value={item.id} key={index}>{item.name} | {item.product_code}</MenuItem>
                                                ))
                                            }
                                        </Select>
                                    </FormControl>
                                </Grid>
                                {
                                    productFormValues.product_type != "material" ?
                                        <>
                                            <Grid item xs={2}>
                                                <TextField
                                                    label="Certificate Number"
                                                    variant="outlined"
                                                    fullWidth
                                                    value={productFormValues.certificate_no}
                                                    onChange={(event) => this.handleProductFormDefaultChange(event, 'certificate_no')}
                                                    error={productFormErrors.certificate_no}
                                                />
                                            </Grid>
                                            <Grid item xs={productFormValues.product_type == "in_house" ? 1 : 2}>
                                                <FormControl fullWidth error={productFormErrors.size_id}>
                                                    <InputLabel>Size</InputLabel>
                                                    <Select
                                                        value={productFormValues.size_id}
                                                        label="Size"
                                                        onChange={this.handleSizeChange}
                                                        defaultValue=""
                                                    >
                                                        <MenuItem value=""></MenuItem>
                                                        {
                                                            this.state.sizeList.map((item, index) => (
                                                                <MenuItem value={item.id} key={index}>{item.name}</MenuItem>
                                                            ))
                                                        }
                                                    </Select>
                                                </FormControl>
                                            </Grid>
                                        </>
                                        : null
                                }
                                {
                                    productFormValues.product_type == "in_house" ?
                                        <Grid item xs={2}>
                                            <FormControl fullWidth error={productFormErrors.worker_id}>
                                                <InputLabel>Worker</InputLabel>
                                                <Select
                                                    value={productFormValues.worker_id}
                                                    label="Worker"
                                                    onChange={this.handleWorkerChange}
                                                    defaultValue=""
                                                >
                                                    <MenuItem value=""></MenuItem>
                                                    {
                                                        this.state.workerList.map((item, index) => (
                                                            <MenuItem value={item.id} key={index}>{item.name}</MenuItem>
                                                        ))
                                                    }
                                                </Select>
                                            </FormControl>
                                        </Grid>
                                        : null

                                }
                                <Grid item xs={12} className='border-radius-0'>
                                    <TableContainer component={Paper}>
                                        <Table sx={{ minWidth: 650 }} aria-label="simple table" className='ratn-table-add-wrapper'>
                                            <TableHead className='ratn-table-header'>
                                                <TableRow>
                                                    <TableCell>Material Name</TableCell>
                                                    <TableCell>Purity</TableCell>
                                                    <TableCell>Quantity</TableCell>
                                                    <TableCell>Weight</TableCell>
                                                    <TableCell>Unit</TableCell>
                                                    <TableCell>Rate</TableCell>
                                                    <TableCell>Amount</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody className='p-invoice-date'>
                                                {
                                                    productFormValues.materials.map((item, index) => (
                                                        <TableRow key={index}>
                                                            <TableCell>{item.material_name}</TableCell>
                                                            <TableCell style={{ minWidth: '150px' }}>
                                                                <FormControl fullWidth error={materialFormErrors[index].purity_id}>
                                                                    <InputLabel>Purity</InputLabel>
                                                                    <Select
                                                                        value={item.purity_id}
                                                                        label="Purity"
                                                                        onChange={(event) => this.handleMaterialFormChange(event, index, 'purity_id')}
                                                                        defaultValue=""
                                                                    >
                                                                        <MenuItem value=""></MenuItem>
                                                                        {
                                                                            item.purities.map((item, index) => (
                                                                                <MenuItem value={item.id} key={index}>{item.name}</MenuItem>
                                                                            ))
                                                                        }
                                                                    </Select>
                                                                </FormControl>
                                                            </TableCell>
                                                            <TableCell>
                                                                <TextField
                                                                    label="Quantity"
                                                                    variant="outlined"
                                                                    fullWidth
                                                                    value={item.quantity}
                                                                    onChange={(event) => this.handleMaterialFormChange(event, index, 'quantity')}
                                                                    error={materialFormErrors[index].quantity}
                                                                />
                                                            </TableCell>
                                                            <TableCell>
                                                                <TextField
                                                                    label="Weight"
                                                                    variant="outlined"
                                                                    fullWidth
                                                                    value={item.weight}
                                                                    onChange={(event) => this.handleMaterialFormChange(event, index, 'weight')}
                                                                    error={materialFormErrors[index].weight}
                                                                />
                                                            </TableCell>
                                                            <TableCell style={{ minWidth: '150px' }}>
                                                                <FormControl fullWidth error={materialFormErrors[index].unit_id}>
                                                                    <InputLabel>Unit</InputLabel>
                                                                    <Select
                                                                        value={item.unit_id}
                                                                        label="Purity"
                                                                        onChange={(event) => this.handleMaterialFormChange(event, index, 'unit_id')}
                                                                        defaultValue=""
                                                                    >
                                                                        <MenuItem value=""></MenuItem>
                                                                        {
                                                                            this.state.unitList.map((item, index) => (
                                                                                <MenuItem value={item.id} key={index}>{item.name}</MenuItem>
                                                                            ))
                                                                        }
                                                                    </Select>
                                                                </FormControl>
                                                            </TableCell>
                                                            <TableCell>
                                                                <TextField
                                                                    label="Rate"
                                                                    variant="outlined"
                                                                    fullWidth
                                                                    value={item.rate}
                                                                    onChange={(event) => this.handleMaterialFormChange(event, index, 'rate')}
                                                                    InputProps={{
                                                                        startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                                                    }}
                                                                    error={materialFormErrors[index].rate}
                                                                />
                                                            </TableCell>
                                                            <TableCell>
                                                                <TextField
                                                                    label="Amount"
                                                                    variant="outlined"
                                                                    fullWidth
                                                                    value={item.amount}
                                                                    disabled
                                                                    error={materialFormErrors[index].amount}
                                                                    InputProps={{
                                                                        startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                                                    }}
                                                                />
                                                            </TableCell>
                                                        </TableRow>
                                                    ))
                                                }
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </Grid>
                                <Grid item xs={2}>
                                    <TextField
                                        label="TOT.WT(IN GRAM)"
                                        variant="outlined"
                                        fullWidth
                                        value={productFormValues.total_weight}
                                        disabled
                                    />
                                </Grid>
                                <Grid item xs={2}>
                                    <TextField
                                        label="SUB TOTAL"
                                        variant="outlined"
                                        fullWidth
                                        value={productFormValues.sub_price}
                                        disabled
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                        }}
                                    />
                                </Grid>
                                <Grid item xs={2}>
                                    <TextField
                                        label="MAKING CHARGE"
                                        variant="outlined"
                                        fullWidth
                                        value={productFormValues.making_charge}
                                        onChange={(event) => this.updateProductMakingCharge(event)}
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                        }}
                                    />
                                </Grid>
                                <Grid item xs={2}>
                                    <TextField
                                        label="REP/TRANS/ETC"
                                        variant="outlined"
                                        fullWidth
                                        value={productFormValues.rep}
                                        onChange={(event) => this.updateProductFormValues(event.target.value, 'rep')}
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                        }}
                                    />
                                </Grid>
                                <Grid item xs={2}>
                                    <TextField
                                        label="TAX"
                                        variant="outlined"
                                        fullWidth
                                        value={productFormValues.tax}
                                        disabled
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                        }}
                                    />
                                </Grid>
                                <Grid item xs={2}>
                                    <TextField
                                        label="TOTAL"
                                        variant="outlined"
                                        fullWidth
                                        value={productFormValues.total}
                                        disabled
                                        InputProps={{
                                            startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                        }}
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <Stack spacing={1} direction="row" className='ratn-footer-buttons' justifyContent="flex-end">
                                        <Button variant="contained" className='conf-button' type="button" onClick={this.handleProductSubmit}>Add Product</Button>
                                        <Button variant="outlined" className='close-button' onClick={this.handleProductDialogClose}>Cancel</Button>
                                    </Stack>
                                </Grid>
                            </Grid>
                        </Box>
                    </DialogContent>
                </Dialog>*/}

        <Dialog
          open={this.state.deleteDialogOpen}
          onClose={this.handleDialogClose}
          fullWidth
          maxWidth="xs"
          className="ratn-dialog-wrapper"
        >
          <DialogTitle>Delete</DialogTitle>
          <DialogContent>
            <DialogContentText id="alert-dialog-slide-description">
              Are you sure want to delete this record?
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Stack spacing={2} direction="row" justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={this.handleDialogClose}
                disabled={this.state.deleteLoading}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                type="button"
                onClick={this.handleDeleteConfirm}
                disabled={this.state.deleteLoading}
              >
                {this.state.deleteLoading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  "Yes, Confirm"
                )}
              </Button>
            </Stack>
          </DialogActions>
        </Dialog>

        <Dialog
          open={this.state.returnDialogOpen}
          onClose={this.returnDialogClose}
          fullWidth
          maxWidth="xs"
          className="ratn-dialog-wrapper"
        >
          <DialogTitle>Return</DialogTitle>
          <DialogContent>
            <DialogContentText id="alert-dialog-slide-description">
              Are you sure want to return these product(s)?
            </DialogContentText>
            {this.state.formValues.due_amount &&
            parseFloat(this.state.return_amount) >
              parseFloat(this.state.formValues.due_amount) ? (
              <>
                <FormControl>
                  <RadioGroup
                    row
                    name="row-radio-buttons-group"
                    value={this.state.payment_type}
                    onChange={(e) =>
                      this.setState({ payment_type: e.target.value })
                    }
                  >
                    <FormControlLabel
                      value="advance"
                      control={<Radio />}
                      label={
                        "Payment move to advance " +
                        displayAmount(
                          parseFloat(this.state.return_amount) -
                            parseFloat(this.state.formValues.due_amount),
                        )
                      }
                    />
                    <FormControlLabel
                      value="return"
                      control={<Radio />}
                      label={
                        "Payment Return " +
                        displayAmount(
                          parseFloat(this.state.return_amount) -
                            parseFloat(this.state.formValues.due_amount),
                        )
                      }
                    />
                  </RadioGroup>
                </FormControl>
                {this.state.payment_type == "return" ? (
                  <FormControl fullWidth>
                    <InputLabel>Payment Mode</InputLabel>
                    <Select
                      className="input-inner"
                      value={this.state.return_payment_mode}
                      fullWidth
                      label="Payment Mode"
                      onChange={(e) =>
                        this.setState({ return_payment_mode: e.target.value })
                      }
                    >
                      <MenuItem value="cash">Cash</MenuItem>
                      <MenuItem value="cheque">Cheque</MenuItem>
                      <MenuItem value="imps_neft">BANKING/RTGS/NEFT</MenuItem>
                      <MenuItem value="online">UPI/PhonePe/Gpay</MenuItem>
                    </Select>
                  </FormControl>
                ) : null}
              </>
            ) : null}
          </DialogContent>
          <DialogActions>
            {!submitting ? (
              <Stack spacing={2} direction="row" justifyContent="flex-end">
                <Button variant="outlined" onClick={this.returnDialogClose}>
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  type="button"
                  onClick={this.handleReturnConfirm}
                >
                  Yes, Confirm
                </Button>
              </Stack>
            ) : (
              <Stack spacing={2} direction="row" justifyContent="flex-end">
                <CircularProgress size="30px" />
              </Stack>
            )}
          </DialogActions>
        </Dialog>

        <Dialog
          open={this.state.materialReturnDialog}
          onClose={this.handleReturnDialogClose}
          fullWidth
          maxWidth="md"
          className="ratn-dialog-wrapper"
        >
          <DialogTitle>Return Product</DialogTitle>
          <DialogContent>
            <DialogContentText></DialogContentText>
            <Box sx={{ flexGrow: 1, m: 0.5 }}>
              {actionProduct ? (
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label="Name"
                      variant="outlined"
                      fullWidth
                      value={actionProduct.product_name}
                      disabled
                      InputProps={{
                        className: "non_disable_text",
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      label="Purity"
                      variant="outlined"
                      fullWidth
                      value={actionProduct.materials[0].purity_name}
                      disabled
                      InputProps={{
                        className: "non_disable_text",
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      label="Avl Qty"
                      variant="outlined"
                      fullWidth
                      value={actionProduct.materials[0].avl_qty}
                      disabled
                      InputProps={{
                        className: "non_disable_text",
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      label="Avl Weight"
                      variant="outlined"
                      fullWidth
                      value={actionProduct.materials[0].avl_weight}
                      disabled
                      InputProps={{
                        className: "non_disable_text",
                        endAdornment: (
                          <InputAdornment position="start">
                            {actionProduct.materials[0].unit_name}
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="Quantity"
                      variant="outlined"
                      fullWidth
                      value={actionProduct.materials[0].return_qty}
                      onChange={(event) =>
                        this.handleReturnMaterial(
                          event.target.value,
                          "return_qty",
                        )
                      }
                      error={this.state.return_qty_error}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="Weight"
                      variant="outlined"
                      fullWidth
                      value={actionProduct.materials[0].return_weight}
                      onChange={(event) =>
                        this.handleReturnMaterial(
                          event.target.value,
                          "return_weight",
                        )
                      }
                      error={this.state.return_weight_error}
                      InputProps={{
                        className: "non_disable_text",
                        endAdornment: (
                          <InputAdornment position="start">
                            {actionProduct.materials[0].unit_name}
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={12}>
                    {!submitting ? (
                      <Stack
                        spacing={1}
                        direction="row"
                        justifyContent="flex-end"
                      >
                        <Button
                          variant="outlined"
                          onClick={this.handleReturnDialogClose}
                        >
                          Close
                        </Button>
                        {this.state.return_products[actionProductIndex]
                          ?.is_return ? (
                          <Button
                            variant="outlined"
                            onClick={this.handleCancelReturn}
                          >
                            Cancel Return
                          </Button>
                        ) : null}
                        <Button
                          variant="contained"
                          type="button"
                          onClick={this.handleReturnMaterialSubmit}
                        >
                          Save
                        </Button>
                      </Stack>
                    ) : (
                      <Stack
                        spacing={1}
                        direction="row"
                        justifyContent="flex-end"
                      >
                        <CircularProgress size="30px" />
                      </Stack>
                    )}
                  </Grid>
                </Grid>
              ) : null}
            </Box>
          </DialogContent>
        </Dialog>

        {/* QR Code Scanner Modal */}
        <Modal
          open={this.state.qrScannerOpen}
          onClose={this.handleCloseQRScanner}
          aria-labelledby="qr-scanner-modal"
          aria-describedby="scan-qr-code-for-invoice-number"
        >
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: 350,
              bgcolor: "background.paper",
              boxShadow: 24,
              p: 4,
              borderRadius: 2,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <Typography
              id="qr-scanner-modal"
              variant="h6"
              component="h2"
              sx={{ mb: 2 }}
            >
              Scan QR Code
            </Typography>
            {this.state.qrScannerError && (
              <Alert severity="warning" sx={{ width: "100%", mb: 2 }}>
                {this.state.qrScannerError}
              </Alert>
            )}
            <Box
              id="qr-reader"
              sx={{ width: "100%", height: 300, mb: 2 }}
            ></Box>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 2, textAlign: "center" }}
            >
              Position the QR code within the frame to scan. Make sure it's
              well-lit and clearly visible.
            </Typography>
            <Box sx={{ display: "flex", width: "100%", gap: 2, mb: 2 }}>
              <Button
                variant="outlined"
                color="primary"
                onClick={this.handleRetryQRScanner}
                fullWidth
              >
                Retry
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={this.handleCloseQRScanner}
                fullWidth
              >
                Cancel
              </Button>
            </Box>
          </Box>
        </Modal>
      </Box>
    );
  }
}

const mapStateToProps = (state) => ({
  supplierList: state.superadmin.supplier.items,
  productList: state.superadmin.product.items,
  materialList: state.superadmin.material.items,
  workerList: state.superadmin.employee.items,
  unitList: state.superadmin.unit.items,
  prePurchaseItems: state.superadmin.purchase.pre_purchase_items,
  actionCalled: state.superadmin.purchase.actionCalled,
  createSuccess: state.superadmin.purchase.createSuccess,
  editSuccess: state.superadmin.purchase.editSuccess,
  successMessage: state.superadmin.purchase.successMessage,
  errorMessage: state.superadmin.purchase.errorMessage,
  auth: state.auth,
  categoryList: state.superadmin.category.items,
  subCategoryList: state.superadmin.subCategory.items,
});

const mapDispatchToProps = (dispatch) => ({
  dispatch,
  actions: bindActionCreators(
    {
      purchasePreStoreList,
      prePurchaseDelete,
      purchaseProductDelete,
      purchaseStore,
      purchaseUpdate,
      supplierList,
      productList,
      employeeList,
      unitList,
      categoryList,
      subCategoryList,
      materialList,
      cartList,
    },
    dispatch,
  ),
});

export default withRouter(
  withSnackbar(
    connect(
      mapStateToProps,
      mapDispatchToProps,
    )(
      reduxForm({
        form: "PurchaseForm",
      })(PurchaseForm),
    ),
  ),
);